import { escape } from './cartography.js';
import { activeInstanceChart } from './instances.js';
import { landmarkChartPoint, normalizeEraId } from './world-landmarks.js';

const ALL_ERAS = [
  'classic', 'forever', 'burning-crusade', 'wrath', 'cataclysm', 'mists',
  'warlords', 'legion', 'battle-for-azeroth', 'shadowlands', 'dragonflight',
  'the-war-within', 'midnight',
];

const TBC_ONWARD = ALL_ERAS.slice(2);
const WRATH_ONWARD = ALL_ERAS.slice(3);
const MOP_ONWARD = ALL_ERAS.slice(5);
const WOD_ONWARD = ALL_ERAS.slice(6);

const CLASSIC_REGIONS = new Set(['kalimdor', 'eastern-kingdoms']);

/**
 * Zone-scale 3D World Bosses and roaming legends placed directly on Azeroth, Outland,
 * and Draenor maps. Every entry references a live Cloudflare R2 GLB showcaseId from
 * showcase-3d-manifest.js and integrates with the World Monument focus & 3D inspect flow.
 */
export const WORLD_BOSS_ROAMERS = [
  {
    id: 'fel-reaver',
    showcaseId: 'doomwalker',
    name: 'Fel Reaver',
    kind: 'roamer',
    lighting: 'fel',
    floating: false,
    accent: '#76ff58',
    emissiveTint: [0.42, 0.95, 0.25, 0.35],
    zoneOnly: true,
    tremorOnClick: true,
    inspectCamera: {
      scale: 7.4,
      tiltRad: 0.94,
      yawOffset: -0.05,
      focusBoost: 0.42,
      slabScale: 3.1,
      slabPose: { yaw: -0.22, pitch: -0.94 },
    },
    lore: {
      category: 'Burning Legion Construct',
      erasLabel: 'The Burning Crusade – Midnight',
      summary: 'A towering fel-forged iron colossus stalking the scorched crimson plains of Hellfire Peninsula, heralded by earth-shaking footfalls and a bone-rattling mechanical foghorn.',
      paragraphs: [
        'Assembled by Mo’arg artificers at Legion Forge Camps across Outland, the Fel Reaver was built as a walking siege engine to pulverize Alliance and Horde outposts venturing past the Stair of Destiny. Powered by volatile fel-iron reactors, the juggernaut marches an unceasing circuit around Hellfire Citadel and the Path of Glory.',
        'For generations of adventurers stepping through the Dark Portal at level 58, the Fel Reaver became Outland’s most notorious rite of passage—somehow sneaking up despite standing six stories tall until the ground violently trembled and its deafening mechanical klaxon echoed directly overhead.',
      ],
      facts: [
        ['Patrol Route', 'Hellfire Citadel & Path of Glory Circuit'],
        ['Signature', 'Earth-Shaking Mechanical Horn'],
        ['Builder', 'Burning Legion · Mo’arg Engineers'],
      ],
    },
    mesh3d: {
      baseHeight: 0.025,
      slabHeight: 0.050,
      zoomDamp: 0.54,
      sink: 0.04,
      tiltNorth: 0.62,
      tiltEast: 0.0,
      yaw: 0.0,
      aspectX: 0.78,
      shadowRadius: 0.015,
      shadowOpacity: 0.42,
    },
    phases: [
      {
        eras: TBC_ONWARD,
        world: 'outland',
        region: 'outland',
        zone: 'hellfire-peninsula',
        zoneUv: [0.56, 0.62],
        eraNote: 'Patrolling Hellfire Peninsula · Outland',
        variant: 'hellfire',
        emissiveTint: [0.42, 0.95, 0.25, 0.35],
        loreNote: 'Striding relentlessly around the ramparts of Hellfire Citadel, the colossus shakes the shattered soil of Outland with every step.',
        patrol: {
          closed: true,
          loopDurationMs: 44000,
          stompCadenceMs: 1400,
          stompBounce: 0.009,
          swayAmp: 0.045,
          stompRings: true,
          color: '#76ff58',
          waypoints: [
            [0.56, 0.62],
            [0.52, 0.72],
            [0.42, 0.73],
            [0.31, 0.64],
            [0.27, 0.50],
            [0.29, 0.39],
            [0.40, 0.35],
            [0.54, 0.37],
            [0.63, 0.48],
          ],
        },
      },
    ],
  },
  {
    id: 'time-lost-proto-drake',
    showcaseId: 'time-lost-proto-drake',
    name: 'Time-Lost Proto-Drake',
    kind: 'roamer',
    lighting: 'gold',
    floating: true,
    accent: '#ffd86b',
    zoneOnly: true,
    inspectCamera: { scale: 7.4, tiltRad: 0.92, yawOffset: 0.04, focusBoost: 0.42 },
    lore: {
      category: 'Rare Aerial Proto-Drake',
      erasLabel: 'Wrath of the Lich King – Midnight',
      summary: 'A bronze-scaled proto-drake adrift from fractured timeways, gliding silently through the freezing mountain passes of The Storm Peaks.',
      paragraphs: [
        'Sharing its elusive spawn cycle with the frost-bound proto-drake Vyragosa, the Time-Lost Proto-Drake traces four interlocking flight paths between Bor’s Breath, the Frozen Lake, the Engine of the Makers, and the icy ridges south of Ulduar.',
        'Prized above almost any mount in Northrend, mount hunters have camped its windswept intersections above the frozen waterfalls for countless hours waiting for the golden silhouette to emerge from the blizzard.',
      ],
      facts: [
        ['Territory', 'The Storm Peaks · Northrend'],
        ['Flight Path', 'Bor’s Breath · Frozen Lake · Ulduar Ridge'],
        ['Rival Spawn', 'Shares cycle with Vyragosa'],
      ],
    },
    mesh3d: {
      baseHeight: 0.015,
      zoomDamp: 0.58,
      hover: 0.012,
      bobAmp: 0.0012,
      bobSpeed: 0.0018,
      bobPhase: 0.9,
      tiltNorth: 0.56,
      tiltEast: 0.0,
      yaw: 0.0,
      aspectX: 1.15,
      shadowRadius: 0.012,
      shadowOpacity: 0.34,
    },
    phases: [
      {
        eras: WRATH_ONWARD,
        world: 'azeroth',
        region: 'northrend',
        zone: 'the-storm-peaks',
        zoneUv: [0.34, 0.73],
        eraNote: 'Soaring over The Storm Peaks · Northrend',
        variant: 'storm-peaks',
        loreNote: 'Wheeling above Bor’s Breath, the Frozen Lake, the Engine of the Makers, Ulduar’s southern ridge, and the frozen waterfall canyon.',
        patrol: {
          closed: true,
          loopDurationMs: 52000,
          stompCadenceMs: 0,
          stompBounce: 0,
          swayAmp: 0.075,
          stompRings: false,
          color: '#ffd86b',
          waypoints: [
            [0.34, 0.73],
            [0.30, 0.58],
            [0.39, 0.48],
            [0.51, 0.38],
            [0.58, 0.49],
            [0.50, 0.65],
          ],
        },
      },
    ],
  },
  {
    id: 'azuregos',
    showcaseId: 'azuregos',
    name: 'Azuregos',
    kind: 'world-boss',
    lighting: 'frost',
    floating: false,
    accent: '#6ad8ff',
    zoneOnly: true,
    inspectCamera: { scale: 7.4, tiltRad: 0.94, yawOffset: 0.04, focusBoost: 0.40 },
    lore: {
      category: 'Blue Dragonflight Guardian',
      erasLabel: 'Classic – Midnight',
      summary: 'A wry, battle-hardened sentinel of the Blue Dragonflight tasked by Malygos with keeping the Highborne relics of Azshara out of reckless mortal hands.',
      paragraphs: [
        'Dispatched to the autumn-gilded ruins along the southern coast of Azshara, Azuregos grew weary of treasure-hunting mortals plundering dangerous arcane artifacts left behind by the Sundering. Rather than suffer fools lightly, he challenged entire raid groups with frost breath, arcane vacuums, and spell-reflecting shields.',
        'Long after Classic adventurers battled him across the Bay of Storms, Azuregos lingered in Azshara—briefly hiding inside the Spirit Realm alongside the Spirit Healer Anara before returning to assist Kalecgos and the reunited Blue Dragonflight.',
      ],
      facts: [
        ['Flight', 'Blue Dragonflight · Arcane & Frost'],
        ['Domain', 'Southern Ruins & Bay of Storms · Azshara'],
        ['Duty', 'Warden of Highborne Artifacts'],
      ],
    },
    mesh3d: {
      baseHeight: 0.020,
      zoomDamp: 0.56,
      sink: 0.04,
      tiltNorth: 0.58,
      tiltEast: 0.0,
      yaw: 0.32,
      aspectX: 1.05,
      shadowRadius: 0.014,
      shadowOpacity: 0.38,
    },
    phases: [
      {
        eras: ALL_ERAS,
        world: 'azeroth',
        region: 'kalimdor',
        zone: 'azshara',
        zoneUv: [0.55, 0.78],
        eraNote: 'Southern Azshara · Kalimdor',
        variant: 'azshara',
        loreNote: 'Protracted vigil over the shattered Highborne columns and coastal cliffs of southern Azshara.',
        patrol: {
          closed: true,
          loopDurationMs: 48000,
          stompCadenceMs: 1800,
          stompBounce: 0.003,
          swayAmp: 0.03,
          stompRings: false,
          color: '#6ad8ff',
          waypoints: [
            [0.55, 0.78],
            [0.61, 0.75],
            [0.60, 0.82],
            [0.51, 0.83],
            [0.49, 0.77],
          ],
        },
      },
    ],
  },
  {
    id: 'lord-kazzak',
    showcaseId: 'lord-kazzak',
    name: 'Lord Kazzak',
    kind: 'world-boss',
    lighting: 'fel',
    floating: false,
    accent: '#78f06a',
    zoneOnly: true,
    inspectCamera: {
      scale: 7.4,
      tiltRad: 0.94,
      yawOffset: -0.05,
      focusBoost: 0.40,
      slabScale: 3.1,
      slabPose: { yaw: -0.24, pitch: -0.94 },
    },
    lore: {
      category: 'Burning Legion Doomguard',
      erasLabel: 'Classic – Midnight',
      summary: 'A ruthless lieutenant of Archimonde who ruled the Tainted Scar in the Blasted Lands before reopening the Dark Portal and ascending to the Throne of Kil’jaeden.',
      paragraphs: [
        'Stranded on Azeroth following the Burning Legion’s defeat at Mount Hyjal, Lord Kazzak carved a demonic stronghold out of the Tainted Scar in the Blasted Lands. Infamous for entering an unstoppable Supreme Mode and healing whenever a combatant fell, Kazzak was even kited all the way into Stormwind Keep during early Azeroth history.',
        'Using an ancient artifact to reignite the Dark Portal at the dawn of the Burning Crusade, he marched back into Outland as Doom Lord Kazzak—taking command of the Legion’s vanguard atop the Throne of Kil’jaeden in northern Hellfire Peninsula.',
      ],
      facts: [
        ['Rank', 'Lieutenant of Archimonde · Doom Lord'],
        ['Classic Lair', 'The Tainted Scar · Blasted Lands'],
        ['Outland Seat', 'Throne of Kil’jaeden · Hellfire Peninsula'],
      ],
    },
    mesh3d: {
      baseHeight: 0.024,
      slabHeight: 0.048,
      zoomDamp: 0.54,
      sink: 0.04,
      tiltNorth: 0.62,
      tiltEast: 0.0,
      yaw: -0.24,
      aspectX: 0.92,
      shadowRadius: 0.015,
      shadowOpacity: 0.42,
    },
    phases: [
      {
        eras: ['classic', 'forever'],
        name: 'Lord Kazzak',
        world: 'azeroth',
        region: 'eastern-kingdoms',
        zone: 'blasted-lands',
        zoneUv: [0.35, 0.49],
        eraNote: 'The Tainted Scar · Blasted Lands',
        variant: 'tainted-scar',
        loreNote: 'Holding court inside the demon-choked crater of the Tainted Scar while scheming to shatter the seal upon the Dark Portal.',
      },
      {
        eras: TBC_ONWARD,
        name: 'Doom Lord Kazzak',
        world: 'outland',
        region: 'outland',
        zone: 'hellfire-peninsula',
        zoneUv: [0.62, 0.17],
        eraNote: 'Throne of Kil’jaeden · Hellfire Peninsula',
        variant: 'throne-of-kiljaeden',
        loreNote: 'Elevated to Doom Lord after reopening the Dark Portal, Kazzak commands the Legion’s northern cliffs above Hellfire Peninsula.',
      },
    ],
  },
  {
    id: 'ysondre',
    showcaseId: 'ysondre',
    name: 'Ysondre',
    kind: 'world-boss',
    lighting: 'fel',
    floating: false,
    accent: '#5ce88c',
    zoneOnly: true,
    inspectCamera: { scale: 7.4, tiltRad: 0.94, yawOffset: 0.05, focusBoost: 0.40 },
    lore: {
      category: 'Dragon of Nightmare',
      erasLabel: 'Classic – Midnight',
      summary: 'One of Ysera’s four great lieutenants corrupted by the Emerald Nightmare, guarding the ancient Great Tree portal inside Duskwood’s Twilight Grove.',
      paragraphs: [
        'Once a serene healer of the Green Dragonflight, Ysondre was ensnared by the creeping corruption of Xavius within the Emerald Dream. Driven into madness alongside Lethon, Emeriss, and Taerar, she crossed through the emerald portals into Azeroth to unleash crackling lightning and demented druids upon anyone approaching the Great Trees.',
        'Though mortal champions eventually helped purge her of the Nightmare’s grasp in Feralas, Ysondre’s vigil beneath the misty boughs of Duskwood’s Twilight Grove remains an iconic memory of Azeroth’s classic world bosses.',
      ],
      facts: [
        ['Flight', 'Green Dragonflight · Nightmare Corrupted'],
        ['Sanctum', 'Twilight Grove · Duskwood'],
        ['Order', 'Four Dragons of Nightmare'],
      ],
    },
    mesh3d: {
      baseHeight: 0.020,
      zoomDamp: 0.56,
      sink: 0.04,
      tiltNorth: 0.58,
      tiltEast: 0.0,
      yaw: -0.35,
      aspectX: 1.05,
      shadowRadius: 0.014,
      shadowOpacity: 0.40,
    },
    phases: [
      {
        eras: ALL_ERAS,
        world: 'azeroth',
        region: 'eastern-kingdoms',
        zone: 'duskwood',
        zoneUv: [0.47, 0.37],
        eraNote: 'Twilight Grove · Duskwood',
        variant: 'twilight-grove',
        loreNote: 'Coiled around the sunken Emerald Dreamway portal in the heart of Duskwood’s Twilight Grove.',
      },
    ],
  },
  {
    id: 'doomwalker',
    showcaseId: 'doomwalker',
    name: 'Doomwalker',
    kind: 'world-boss',
    lighting: 'fel',
    floating: false,
    accent: '#5ef272',
    zoneOnly: true,
    inspectCamera: {
      scale: 7.4,
      tiltRad: 0.94,
      yawOffset: -0.05,
      focusBoost: 0.40,
      slabScale: 3.1,
      slabPose: { yaw: -0.26, pitch: -0.94 },
    },
    lore: {
      category: 'Siege Fel Reaver',
      erasLabel: 'The Burning Crusade – Midnight',
      summary: 'An immense, heavily armored Burning Legion war-construct marching sentinel directly outside the breached gates of the Black Temple.',
      paragraphs: [
        'Deployed by the Burning Legion to lay siege to Illidan Stormrage’s fortress in Shadowmoon Valley, Doomwalker represents the pinnacle of Mo’arg mechanical warfare—reinforced with blazing fel-steel plating, seismic shockwave generators, and chain-lightning capacitors.',
        'Pacing back and forth before the battered entrance of the Black Temple, the titan forced raid parties to weather its devastating Earthquake tremors and Overrun charges before they could even claim the approaches to Karabor.',
      ],
      facts: [
        ['Station', 'Gates of the Black Temple · Shadowmoon Valley'],
        ['Arsenal', 'Earthquake · Overrun · Chain Lightning'],
        ['Target', 'Illidan Stormrage’s Illidari'],
      ],
    },
    mesh3d: {
      baseHeight: 0.025,
      slabHeight: 0.050,
      zoomDamp: 0.54,
      sink: 0.04,
      tiltNorth: 0.62,
      tiltEast: 0.0,
      yaw: -0.45,
      aspectX: 0.78,
      shadowRadius: 0.015,
      shadowOpacity: 0.42,
    },
    phases: [
      {
        eras: TBC_ONWARD,
        world: 'outland',
        region: 'outland',
        zone: 'shadowmoon-valley',
        zoneUv: [0.71, 0.44],
        eraNote: 'Gates of the Black Temple · Shadowmoon Valley',
        variant: 'black-temple',
        loreNote: 'Marching a relentless siege perimeter across the fel-scarred courtyard directly outside the Black Temple.',
        patrol: {
          closed: true,
          loopDurationMs: 32000,
          stompCadenceMs: 1650,
          stompBounce: 0.006,
          swayAmp: 0.035,
          stompRings: false,
          color: '#5ef272',
          waypoints: [
            [0.71, 0.44],
            [0.73, 0.49],
            [0.69, 0.51],
            [0.67, 0.46],
            [0.69, 0.41],
          ],
        },
      },
    ],
  },
  {
    id: 'sha-of-anger',
    showcaseId: 'sha-of-anger',
    name: 'Sha of Anger',
    kind: 'world-boss',
    lighting: 'void',
    floating: false,
    accent: '#c27cff',
    zoneOnly: true,
    inspectCamera: { scale: 7.4, tiltRad: 0.94, yawOffset: 0.04, focusBoost: 0.40 },
    lore: {
      category: 'Prime Sha of Y’Shaarj',
      erasLabel: 'Mists of Pandaria – Midnight',
      summary: 'A colossal manifestation of wrath born from the dying breath of the Old God Y’Shaarj, erupting across the windswept steppes of Kun-Lai Summit.',
      paragraphs: [
        'Sealed away millennia ago by Emperor Shaohao, the Sha of Anger broke free when the Alliance-Horde war washed ashore on Pandaria and inflamed the passions of the continent. Towering in jagged monochrome fire, it terrorized the grummle trails around One Keg and the Burlap Waystation.',
        'Channeling Seething Corruption and Growing Anger to turn allies against one another, the Sha became a rallying point for Pandaria’s defenders—and one of the most sought-after mounts in Azeroth, the Heavenly Onyx Cloud Serpent.',
      ],
      facts: [
        ['Origin', 'Last Breath of Y’Shaarj'],
        ['Domain', 'One Keg & Burlap Trail · Kun-Lai Summit'],
        ['Trophy', 'Heavenly Onyx Cloud Serpent'],
      ],
    },
    mesh3d: {
      baseHeight: 0.026,
      zoomDamp: 0.54,
      sink: 0.05,
      tiltNorth: 0.60,
      tiltEast: 0.0,
      yaw: 0.15,
      aspectX: 0.88,
      shadowRadius: 0.015,
      shadowOpacity: 0.42,
    },
    phases: [
      {
        eras: MOP_ONWARD,
        world: 'azeroth',
        region: 'pandaria',
        zone: 'kun-lai-summit',
        zoneUv: [0.54, 0.62],
        eraNote: 'One Keg & Burlap Trail · Kun-Lai Summit',
        variant: 'kun-lai',
        loreNote: 'Stalking the storm-swept southern plains of Kun-Lai Summit between One Keg and the Burlap Waystation.',
        patrol: {
          closed: true,
          loopDurationMs: 38000,
          stompCadenceMs: 1750,
          stompBounce: 0.004,
          swayAmp: 0.032,
          stompRings: false,
          color: '#c27cff',
          waypoints: [
            [0.54, 0.62],
            [0.60, 0.65],
            [0.57, 0.71],
            [0.49, 0.70],
            [0.48, 0.63],
          ],
        },
      },
    ],
  },
  {
    id: 'nalak',
    showcaseId: 'nalak',
    name: 'Nalak, the Storm Lord',
    kind: 'world-boss',
    lighting: 'frost',
    floating: true,
    accent: '#70dcff',
    zoneOnly: true,
    inspectCamera: { scale: 7.6, tiltRad: 0.92, yawOffset: 0.04, focusBoost: 0.42 },
    lore: {
      category: 'Thunder Cloud Serpent',
      erasLabel: 'Mists of Pandaria – Midnight',
      summary: 'Lei Shen’s tempest-wreathed hatchling grown into a colossal cloud serpent, circling the lightning-lashed courtyard before the Throne of Thunder.',
      paragraphs: [
        'Discovered as a rare storm-born clutch when the Thunder King conquered the Zandalari and forged his empire, Nalak was raised atop the fortress of the Isle of Thunder to guard the gates of Lei Shen’s citadel. Even after the Thunder King’s death, Nalak remained bound to the storm-racked sky above the citadel.',
        'When the Zandalari resurrected Lei Shen, Nalak once again unleashed Arc Nova and Stormcloud upon the Kirin Tor Offensive and Sunreaver Onslaught forces storming the plaza.',
      ],
      facts: [
        ['Master', 'Lei Shen, the Thunder King'],
        ['Domain', 'Throne of Thunder Plaza · Isle of Thunder'],
        ['Trophy', 'Thundering Cobalt Cloud Serpent'],
      ],
    },
    mesh3d: {
      baseHeight: 0.013,
      zoomDamp: 0.58,
      hover: 0.011,
      bobAmp: 0.0012,
      bobSpeed: 0.0017,
      bobPhase: 1.5,
      tiltNorth: 0.56,
      tiltEast: 0.0,
      yaw: 0.0,
      aspectX: 1.25,
      shadowRadius: 0.011,
      shadowOpacity: 0.34,
    },
    phases: [
      {
        eras: MOP_ONWARD,
        world: 'azeroth',
        region: 'pandaria',
        zone: 'isle-of-thunder',
        zoneUv: [0.60, 0.37],
        eraNote: 'Throne of Thunder Plaza · Isle of Thunder',
        variant: 'isle-of-thunder',
        loreNote: 'Circling through the crackling storm clouds directly above the central courtyard of the Throne of Thunder.',
        patrol: {
          closed: true,
          loopDurationMs: 36000,
          stompCadenceMs: 0,
          stompBounce: 0,
          swayAmp: 0.06,
          stompRings: false,
          color: '#70dcff',
          waypoints: [
            [0.60, 0.37],
            [0.65, 0.41],
            [0.62, 0.46],
            [0.56, 0.44],
            [0.55, 0.38],
          ],
        },
      },
    ],
  },
  {
    id: 'oondasta',
    showcaseId: 'oondasta',
    name: 'Oondasta',
    kind: 'world-boss',
    lighting: 'ember',
    floating: false,
    accent: '#ff8a4c',
    zoneOnly: true,
    inspectCamera: { scale: 7.6, tiltRad: 0.94, yawOffset: -0.04, focusBoost: 0.40 },
    lore: {
      category: 'Zandalari War-Devilsaur',
      erasLabel: 'Mists of Pandaria – Midnight',
      summary: 'A gargantuan devilsaur lord armored in gilded Zandalari war-plate and empowered by primal loa magic, reigning over the primal crater of the Isle of Giants.',
      paragraphs: [
        'Bred by Zandalari beastmasters to serve as the living centerpiece of their war host, Oondasta was fitted with heavy golden battle-harness and infused with destructive Spiritfire Beam energy. Its mere presence turned the northern Isle of Giants into a graveyard of crushed raid parties.',
        'At the height of the Thunder King’s return, Oondasta’s Frill Blast and Growing Fury famously carpeted the island’s central hollow in skeletons—cementing its reputation as one of the deadliest outdoor encounters ever unleashed.',
      ],
      facts: [
        ['Handlers', 'Zandalari Beastmasters'],
        ['Territory', 'Central Crater · Isle of Giants'],
        ['Trophy', 'Cobalt Primordial Direhorn'],
      ],
    },
    mesh3d: {
      baseHeight: 0.021,
      zoomDamp: 0.56,
      sink: 0.04,
      tiltNorth: 0.60,
      tiltEast: 0.0,
      yaw: 0.25,
      aspectX: 1.0,
      shadowRadius: 0.014,
      shadowOpacity: 0.40,
    },
    phases: [
      {
        eras: MOP_ONWARD,
        world: 'azeroth',
        region: 'pandaria',
        zone: 'isle-of-giants',
        zoneUv: [0.50, 0.54],
        eraNote: 'Center of Isle of Giants · Pandaria',
        variant: 'isle-of-giants',
        loreNote: 'Prowling the bone-strewn central clearing of the Isle of Giants north of Kun-Lai Summit.',
        patrol: {
          closed: true,
          loopDurationMs: 34000,
          stompCadenceMs: 1550,
          stompBounce: 0.005,
          swayAmp: 0.038,
          stompRings: false,
          color: '#ff8a4c',
          waypoints: [
            [0.50, 0.54],
            [0.56, 0.52],
            [0.57, 0.59],
            [0.49, 0.61],
            [0.44, 0.56],
          ],
        },
      },
    ],
  },
  {
    id: 'rukhmar',
    showcaseId: 'rukhmar',
    name: 'Rukhmar',
    kind: 'world-boss',
    lighting: 'ember',
    floating: true,
    accent: '#ffb248',
    zoneOnly: true,
    inspectCamera: {
      scale: 7.4,
      tiltRad: 0.92,
      yawOffset: 0.04,
      focusBoost: 0.42,
      slabScale: 3.1,
      slabPose: { yaw: -0.24, pitch: -0.92 },
    },
    lore: {
      category: 'Apexis Solar Goddess',
      erasLabel: 'Warlords of Draenor – Midnight',
      summary: 'The radiant sun-bird deity of the high arakkoa, wheeling like a living star around the soaring golden spires of Skyreach.',
      paragraphs: [
        'Revered by the winged Adherents of Rukhmar as the incarnate sun and creator of the arakkoa people, the blazing firehawk circled the highest peaks of the Spires of Arak in a wide celestial orbit. From Skyreach’s Apexis weapon arrays, her devout priests drew upon her solar fury to scorch the cursed outcasts below.',
        'Descending in a tempest of feathers, Solar Breath, and blazing phoenixes when challenged, Rukhmar tested Draenor’s champions in the open sky—rewarding the luckiest with the coveted Solar Spirehawk.',
      ],
      facts: [
        ['Pantheon', 'Arakkoa Sun Deity · Draenor'],
        ['Orbit', 'Skyreach Summit · Spires of Arak'],
        ['Trophy', 'Solar Spirehawk'],
      ],
    },
    mesh3d: {
      baseHeight: 0.014,
      slabHeight: 0.034,
      zoomDamp: 0.58,
      hover: 0.013,
      bobAmp: 0.0012,
      bobSpeed: 0.0018,
      bobPhase: 2.3,
      tiltNorth: 0.56,
      tiltEast: 0.0,
      yaw: 0.0,
      aspectX: 1.32,
      shadowRadius: 0.012,
      shadowOpacity: 0.36,
    },
    phases: [
      {
        eras: WOD_ONWARD,
        world: 'draenor',
        region: 'draenor',
        zone: 'spires-of-arak',
        zoneUv: [0.37, 0.39],
        eraNote: 'Skyreach Summit · Spires of Arak',
        variant: 'skyreach',
        loreNote: 'Tracing a sweeping solar ring high above the crystalline towers of Skyreach in the Spires of Arak.',
        patrol: {
          closed: true,
          loopDurationMs: 46000,
          stompCadenceMs: 0,
          stompBounce: 0,
          swayAmp: 0.07,
          stompRings: false,
          color: '#ffb248',
          waypoints: [
            [0.37, 0.39],
            [0.45, 0.33],
            [0.53, 0.39],
            [0.51, 0.48],
            [0.41, 0.50],
            [0.34, 0.45],
          ],
        },
      },
    ],
  },
];

export const WORLD_BOSS_ROAMER_BY_ID = new Map(WORLD_BOSS_ROAMERS.map(item => [item.id, item]));

// ---------------------------------------------------------------------------
// Smooth Closed Catmull-Rom Patrol Engine
// ---------------------------------------------------------------------------

function catmullRomPoint(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const u = 0.5 * (
    (2 * p1[0]) +
    (-p0[0] + p2[0]) * t +
    (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
    (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
  );
  const v = 0.5 * (
    (2 * p1[1]) +
    (-p0[1] + p2[1]) * t +
    (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
    (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
  );
  return [u, v];
}

function catmullRomTangent(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const du = 0.5 * (
    (-p0[0] + p2[0]) +
    2 * (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t +
    3 * (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t2
  );
  const dv = 0.5 * (
    (-p0[1] + p2[1]) +
    2 * (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t +
    3 * (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t2
  );
  return [du, dv];
}

function segmentControlPoints(waypoints, segIndex, closed) {
  const n = waypoints.length;
  const idx = k => (closed ? ((k % n) + n) % n : Math.max(0, Math.min(n - 1, k)));
  return [
    waypoints[idx(segIndex - 1)],
    waypoints[idx(segIndex)],
    waypoints[idx(segIndex + 1)],
    waypoints[idx(segIndex + 2)],
  ];
}

const patrolArcCache = new WeakMap();

function getPatrolArcTable(patrol) {
  const cached = patrolArcCache.get(patrol);
  if (cached) return cached;
  const waypoints = patrol.waypoints || [];
  const n = waypoints.length;
  const closed = patrol.closed !== false;
  const segCount = closed ? n : Math.max(1, n - 1);
  const cumulative = [0];
  let total = 0;
  for (let i = 0; i < segCount; i++) {
    const a = waypoints[i];
    const b = waypoints[(i + 1) % n];
    const len = Math.max(1e-5, Math.hypot(b[0] - a[0], b[1] - a[1]));
    total += len;
    cumulative.push(total);
  }
  const table = { segCount, cumulative, total: total || 1, closed };
  patrolArcCache.set(patrol, table);
  return table;
}

/**
 * Evaluate a patrolling creature's smooth position, velocity tangent, heading yaw,
 * heavy footfall bounce, shockwave pulse, and stride/banking sway at `timeMs`.
 */
export function evaluatePatrolPosition(patrol, timeMs = 0) {
  const waypoints = patrol?.waypoints;
  if (!Array.isArray(waypoints) || !waypoints.length) return null;

  const tMs = Number.isFinite(timeMs) ? timeMs : 0;
  const duration = Math.max(1, Number(patrol.loopDurationMs) || 40000);
  const progress = (((tMs % duration) + duration) % duration) / duration;

  const cadence = Number(patrol.stompCadenceMs) > 0 ? Number(patrol.stompCadenceMs) : 0;
  const stompPhase = cadence > 0
    ? (((tMs % cadence) + cadence) % cadence) / cadence
    : 0;
  const stompBounce = Number(patrol.stompBounce) || 0;
  const bounceY = cadence > 0 && stompBounce > 0
    ? Math.abs(Math.sin(Math.PI * stompPhase)) * stompBounce
    : 0;
  const stompPulse = cadence > 0
    ? Math.pow(Math.max(0, 1 - stompPhase), 3.2)
    : 0;
  const swayAmp = Number(patrol.swayAmp) || 0;
  const sway = swayAmp > 0
    ? (cadence > 0
        ? Math.sin((Math.PI * tMs) / cadence) * swayAmp
        : Math.sin((2 * Math.PI * tMs) / 3600) * swayAmp)
    : 0;

  if (waypoints.length === 1) {
    return {
      uv: [waypoints[0][0], waypoints[0][1]],
      tangent: [0, 1],
      yaw: 0,
      progress,
      stompPhase,
      stompPulse,
      bounceY,
      sway,
    };
  }

  const { segCount, cumulative, total, closed } = getPatrolArcTable(patrol);
  const targetDist = progress * total;
  let segIndex = 0;
  while (segIndex < segCount - 1 && cumulative[segIndex + 1] <= targetDist) {
    segIndex++;
  }
  const segStart = cumulative[segIndex];
  const segLen = Math.max(1e-6, cumulative[segIndex + 1] - segStart);
  const localT = Math.max(0, Math.min(1, (targetDist - segStart) / segLen));

  const [p0, p1, p2, p3] = segmentControlPoints(waypoints, segIndex, closed);
  const uv = catmullRomPoint(p0, p1, p2, p3, localT);
  const rawTangent = catmullRomTangent(p0, p1, p2, p3, localT);
  const tanLen = Math.hypot(rawTangent[0], rawTangent[1]);
  const tangent = tanLen > 1e-6 ? [rawTangent[0] / tanLen, rawTangent[1] / tanLen] : [0, 1];
  // In map UV space (+u east, +v south), world-landmark-gl forward aligns with +south at yaw = 0.
  const yaw = Math.atan2(-tangent[0], tangent[1]);

  return {
    uv,
    tangent,
    yaw,
    progress,
    stompPhase,
    stompPulse,
    bounceY,
    sway,
  };
}

/**
 * Sample a smooth closed (or open) Catmull-Rom patrol path as an array of `[u, v]` points
 * for crisp SVG patrol loop rendering.
 */
export function samplePatrolCurve(patrol, stepsPerSegment = 10) {
  const waypoints = patrol?.waypoints;
  if (!Array.isArray(waypoints) || !waypoints.length) return [];
  if (waypoints.length === 1) return [[waypoints[0][0], waypoints[0][1]]];

  const closed = patrol.closed !== false;
  const steps = Math.max(1, Math.floor(Number(stepsPerSegment) || 10));
  const segCount = closed ? waypoints.length : waypoints.length - 1;
  const points = [];

  for (let seg = 0; seg < segCount; seg++) {
    const [p0, p1, p2, p3] = segmentControlPoints(waypoints, seg, closed);
    for (let s = 0; s < steps; s++) {
      points.push(catmullRomPoint(p0, p1, p2, p3, s / steps));
    }
  }
  if (!closed) {
    const last = waypoints[waypoints.length - 1];
    points.push([last[0], last[1]]);
  }
  return points;
}

// ---------------------------------------------------------------------------
// Era Resolution & 3D Map Placement
// ---------------------------------------------------------------------------

function materializePhase(boss, phase, era) {
  return {
    id: boss.id,
    showcaseId: boss.showcaseId,
    name: phase.name || boss.name,
    kind: boss.kind,
    floating: Boolean(boss.floating),
    zoneOnly: boss.zoneOnly !== false,
    tremorOnClick: Boolean(phase.tremorOnClick ?? boss.tremorOnClick),
    lighting: phase.lighting || boss.lighting,
    accent: phase.accent || boss.accent,
    world: phase.world,
    region: phase.region,
    zone: phase.zone,
    zoneUv: phase.zoneUv,
    patrol: phase.patrol || boss.patrol || null,
    eraNote: phase.eraNote,
    variant: phase.variant || 'default',
    emissiveTint: phase.emissiveTint || boss.emissiveTint || null,
    mesh3d: phase.mesh3d ? { ...boss.mesh3d, ...phase.mesh3d } : (boss.mesh3d || null),
    inspectCamera: boss.inspectCamera || null,
    lore: boss.lore
      ? { ...boss.lore, phaseNote: phase.loreNote || '' }
      : null,
    era,
  };
}

/**
 * Resolve all active world bosses and roaming legends for a given expansion/era
 * and optional world / region / zone / edition filter.
 */
export function getActiveWorldBossRoamers(expansionOrId, { world = null, region = null, zone = null, edition = null } = {}) {
  const era = normalizeEraId(expansionOrId);
  const resolved = [];
  for (const boss of WORLD_BOSS_ROAMERS) {
    for (const phase of boss.phases) {
      if (!phase.eras.includes(era)) continue;
      if (world && phase.world !== world) continue;
      if (region && phase.region !== region) continue;
      if (zone && phase.zone !== zone) continue;
      if (zone && phase.excludeZones?.includes(zone)) continue;
      if (edition && edition !== 'retail' && (phase.world !== 'azeroth' || !CLASSIC_REGIONS.has(phase.region))) continue;
      resolved.push(materializePhase(boss, phase, era));
    }
  }
  return resolved;
}

/**
 * Look up a specific world boss or roamer's active era-resolved metadata.
 */
export function resolveWorldBossRoamer(id, expansionOrId, { world = null, zone = null } = {}) {
  if (!id) return null;
  const exact = getActiveWorldBossRoamers(expansionOrId, { world, zone }).find(item => item.id === id);
  if (exact) return exact;
  if (zone) {
    const byWorld = getActiveWorldBossRoamers(expansionOrId, { world }).find(item => item.id === id);
    if (byWorld) return byWorld;
  }
  const anyWorld = getActiveWorldBossRoamers(expansionOrId).find(item => item.id === id);
  if (anyWorld) return anyWorld;
  const raw = WORLD_BOSS_ROAMER_BY_ID.get(id);
  if (!raw) return null;
  return materializePhase(raw, raw.phases[0], normalizeEraId(expansionOrId));
}

function isBossVisibleForView(state, entry, scale) {
  if (state.zone) return state.zone === entry.zone;
  return Boolean(state.region && state.region === entry.region && scale >= 2.8);
}

/**
 * Resolve active 3D world boss & roamer placements (with live animated patrol coordinates,
 * heading yaw, stomp bounce, and stride sway) for WebGL rendering on the globe or slab.
 */
export function active3DBossesForState(
  state,
  { world = 'azeroth', scale = 1, focusedId = null, focusProgress = 0, animTimeMs = 0 } = {},
) {
  if (!state?.catalog) return [];
  if (state.worldBosses === false) return [];
  if (state.layoutEditing || state.city || activeInstanceChart(state)) return [];

  const active = getActiveWorldBossRoamers(state.expansion, {
    world,
    edition: state.edition,
  });
  const placements = [];

  for (const entry of active) {
    if (!isBossVisibleForView(state, entry, scale)) continue;

    const motion = entry.patrol ? evaluatePatrolPosition(entry.patrol, animTimeMs) : null;
    const currentUv = motion ? motion.uv : entry.zoneUv;
    const site = landmarkChartPoint(state.catalog, { ...entry, zoneUv: currentUv }, {
      scale,
      activeRegion: state.region,
      activeZone: state.zone,
    });
    if (!site) continue;

    const basePlacement = entry.mesh3d || {};
    const boost = focusedId === entry.id && focusProgress > 0
      ? 1 + (entry.inspectCamera?.focusBoost ?? 0.38) * focusProgress
      : 1;
    const placement = {
      ...basePlacement,
      yaw: motion ? motion.yaw + (basePlacement.yawOffset ?? 0) : (basePlacement.yaw ?? 0),
      hover: (basePlacement.hover ?? 0) + (motion?.bounceY ?? 0),
      tiltEast: (basePlacement.tiltEast ?? 0) + (motion?.sway ?? 0),
      isMoving: Boolean(entry.patrol),
    };
    if (boost !== 1) placement.focusScale = boost;

    placements.push({
      id: entry.id,
      showcaseId: entry.showcaseId,
      name: entry.name,
      kind: entry.kind,
      floating: entry.floating,
      variant: entry.variant,
      emissiveTint: entry.emissiveTint,
      placement,
      site,
      patrolState: motion,
    });
  }

  return placements;
}

// ---------------------------------------------------------------------------
// SVG Overlay: Patrol Loops, Fel Reaver Stomp Shockwaves & Clickable Hit Targets
// ---------------------------------------------------------------------------

function patrolPathSvg(state, entry, project, scale, { persistent = false, hovered = false } = {}) {
  const samples = samplePatrolCurve(entry.patrol, 10);
  if (samples.length < 2) return '';

  const projected = [];
  let allVisible = true;
  for (const uv of samples) {
    const chart = landmarkChartPoint(state.catalog, { ...entry, zoneUv: uv }, {
      scale,
      activeRegion: state.region,
      activeZone: state.zone,
    });
    if (!chart) {
      allVisible = false;
      continue;
    }
    const [x, y, depth] = project(chart[0], chart[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y) || depth < 0.08) {
      allVisible = false;
      continue;
    }
    projected.push([x, y]);
  }
  if (projected.length < 2) return '';

  const commands = projected
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
  const closedPath = entry.patrol.closed !== false && allVisible ? `${commands} Z` : commands;
  const stroke = escape(entry.patrol.color || entry.accent || '#76ff58');
  const classes = [
    'boss-patrol-path',
    `boss-patrol-path--${entry.id}`,
    persistent ? 'is-persistent' : '',
    hovered ? 'is-hovered' : '',
  ].filter(Boolean).join(' ');

  return `<path class="${classes}" d="${closedPath}" fill="none" stroke="${stroke}" data-patrol-for="${entry.id}" aria-hidden="true"/>`;
}

function stompRingsSvg(entry, motion, x, y, animTimeMs) {
  if (!entry.patrol?.stompRings) return '';
  if (!Number.isFinite(x) || !Number.isFinite(y)) return '';
  const color = escape(entry.patrol.color || entry.accent || '#76ff58');

  // Static subtle ground halo when animation is paused or reduced-motion is active.
  if (animTimeMs === 0) {
    return `<circle class="fel-stomp-ring fel-stomp-ring--static" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="18.0"
      fill="none" stroke="${color}" stroke-width="1.6" stroke-opacity="0.34" aria-hidden="true"/>`;
  }

  const basePhase = motion?.stompPhase ?? 0;
  const rings = [basePhase, (basePhase + 0.45) % 1];
  return rings.map((p, idx) => {
    const r = 8 + p * 34;
    const opacity = Math.max(0, (1 - p) * (1 - p) * 0.72);
    const strokeWidth = Math.max(0.8, 2.4 - p * 1.4);
    return `<circle class="fel-stomp-ring fel-stomp-ring--${idx}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"
      fill="none" stroke="${color}" stroke-width="${strokeWidth.toFixed(2)}" stroke-opacity="${opacity.toFixed(3)}" aria-hidden="true"/>`;
  }).join('');
}

/**
 * Render the Living Zones SVG overlay containing patrol route paths, animated Fel Reaver
 * stomp shockwave rings, and transparent clickable 3D hit targets wired into the existing
 * `data-action="world-landmark"` focus & 3D inspect pipeline.
 */
export function worldBossOverlay(
  state,
  project,
  width,
  height,
  scale = 1,
  landmarkHits = null,
  { hoveredId = null, animTimeMs = 0 } = {},
) {
  if (!state || !state.catalog || !project) return '';
  if (state.worldBosses === false) return '';
  if (state.cinematic || state.audioTour?.tour || state.layoutEditing || state.city) return '';
  if (activeInstanceChart(state)) return '';

  const selectedRegion = state.catalog.regionById.get(state.region);
  const currentWorld = selectedRegion?.world || 'azeroth';
  if (currentWorld !== 'azeroth' && currentWorld !== 'outland' && currentWorld !== 'draenor') return '';
  if (selectedRegion?.diagram || selectedRegion?.standaloneChart) return '';

  const active = getActiveWorldBossRoamers(state.expansion, {
    world: currentWorld,
    edition: state.edition,
  });
  if (!active.length) return '';

  const paths = [];
  const rings = [];
  const targets = [];

  for (const entry of active) {
    if (!isBossVisibleForView(state, entry, scale)) continue;

    const motion = entry.patrol ? evaluatePatrolPosition(entry.patrol, animTimeMs) : null;
    const currentUv = motion ? motion.uv : entry.zoneUv;
    const chart = landmarkChartPoint(state.catalog, { ...entry, zoneUv: currentUv }, {
      scale,
      activeRegion: state.region,
      activeZone: state.zone,
    });
    const projected = chart ? project(chart[0], chart[1]) : [NaN, NaN, -1];
    const [x, y, depth] = projected;
    const hit3d = landmarkHits?.get?.(entry.id) || null;

    if (!hit3d?.visible) {
      if (!chart || !Number.isFinite(x) || !Number.isFinite(y) || depth < 0.16) continue;
      if (x < -36 || x > width + 36 || y < -36 || y > height + 36) continue;
    }

    const isHovered = hoveredId === entry.id;
    const isPersistentFelReaver = entry.id === 'fel-reaver' && state.zone === 'hellfire-peninsula';
    if (entry.patrol && (isPersistentFelReaver || isHovered)) {
      const pathMarkup = patrolPathSvg(state, entry, project, scale, {
        persistent: isPersistentFelReaver,
        hovered: isHovered,
      });
      if (pathMarkup) paths.push(pathMarkup);
    }

    if (entry.patrol?.stompRings) {
      const ringX = hit3d?.visible && Number.isFinite(hit3d.base?.[0]) ? hit3d.base[0] : x;
      const ringY = hit3d?.visible && Number.isFinite(hit3d.base?.[1]) ? hit3d.base[1] : y;
      const ringMarkup = stompRingsSvg(entry, motion, ringX, ringY, animTimeMs);
      if (ringMarkup) rings.push(ringMarkup);
    }

    const aria = escape(`${entry.name} — ${entry.eraNote} · Click to inspect in 3D`);
    const tremorAttr = entry.tremorOnClick ? ' data-tremor="true"' : '';

    if (hit3d?.visible) {
      const rx = Math.max(18, Math.min(72, hit3d.rx * 1.08));
      const ry = Math.max(18, Math.min(72, hit3d.ry * 1.08));
      targets.push(`<g class="map-target world-landmark world-landmark--3d world-landmark--boss world-landmark--${entry.id}" data-action="world-landmark"
          data-id="${entry.id}" data-showcase="${entry.showcaseId}" data-kind="${entry.kind}" data-variant="${escape(entry.variant)}"${tremorAttr}
          role="button" tabindex="0" aria-label="${aria}" transform="translate(${hit3d.cx.toFixed(1)},${hit3d.cy.toFixed(1)})"
          style="--wl-accent:${entry.accent}">
        <title>${aria}</title>
        <ellipse class="world-landmark-hit" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}"/>
      </g>`);
    } else {
      targets.push(`<g class="map-target world-landmark world-landmark--3d world-landmark--boss world-landmark--${entry.id}" data-action="world-landmark"
          data-id="${entry.id}" data-showcase="${entry.showcaseId}" data-kind="${entry.kind}" data-variant="${escape(entry.variant)}"${tremorAttr}
          role="button" tabindex="0" aria-label="${aria}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"
          style="--wl-accent:${entry.accent}">
        <title>${aria}</title>
        <circle class="world-landmark-hit" r="24"/>
      </g>`);
    }
  }

  if (!targets.length) return '';
  return `<g class="world-bosses-layer" aria-label="World bosses and roaming legends">${paths.join('')}${rings.join('')}${targets.join('')}</g>`;
}
