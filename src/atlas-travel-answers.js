export const atlasTravelAnswers = new Map([
  ['/midnight/quelthalas/harandar/', {
    description: 'Enter Harandar through Fairbreeze Village during the WoW: Midnight campaign. Return through Silvermoon City after unlocking its portal.',
    answers: [
      {
        question: 'How do you get to Harandar in WoW: Midnight?',
        answer: 'Pick up the Harandar quest from the Midnight Scouting Map in Silvermoon City. Meet Orweyna in Fairbreeze Village in Eversong Woods, then take the portal she opens during The Root Cause.',
      },
      {
        question: 'Where is the Harandar portal if you left during the campaign?',
        answer: 'Go back to Fairbreeze Village if you left before unlocking the Silvermoon portal. After you unlock it, you can return to Harandar from the Gardens of Remembrance on the west side of Silvermoon City.',
      },
    ],
    links: [
      { label: 'Silvermoon City map', href: '/midnight/quelthalas/eversong-woods/silvermoon-city/' },
      { label: 'Eversong Woods map', href: '/midnight/quelthalas/eversong-woods/' },
    ],
  }],
  ['/atlas/retail/the-voidspire/', {
    description: 'The Voidspire raid entrance is at 45.4, 64.0 in Voidstorm in WoW: Midnight. Find the entrance, the Story Mode NPC, and the raid bosses.',
    answers: [
      {
        question: 'Where is the Voidspire raid entrance?',
        answer: 'The Voidspire raid entrance is near the centre of Voidstorm at 45.4, 64.0 on the Voidstorm map (map ID 2405).',
        waypoint: '/way #2405 45.4 64.0 The Voidspire',
      },
      {
        question: 'How do you enter the Voidspire in Story Mode?',
        answer: 'Finish the Foothold questline through War of Light and Shadow, then complete Charge of the Vanguard. Speak to Venzilion the Reality Cracker by the summoning stone outside the raid at 44.6, 66.0 in Voidstorm.',
        waypoint: '/way #2405 44.6 66.0 Venzilion the Reality Cracker',
      },
    ],
    links: [
      { label: 'The Voidspire audio tour', href: '/tours/raid-the-voidspire/' },
    ],
  }],
  ['/forever/kalimdor/mount-hyjal/', {
    description: 'Reach Mount Hyjal through Darkwhisper Gorge in WoW: Forever. Find the Hyjal Summit raid by Nordrassil and the Barrow Deeps entrances.',
    answers: [
      {
        question: 'How do you get to Mount Hyjal in WoW: Forever?',
        answer: 'From Winterspring, take the road through Darkwhisper Gorge into Mount Hyjal. If you have already unlocked it, you can take a flight path to Fayran Elthas in Mount Hyjal on either faction.',
      },
      {
        question: 'Where is the Hyjal Summit raid entrance?',
        answer: 'The entrance to Hyjal Summit is near Nordrassil at 89.0, 32.0 on the Mount Hyjal map in WoW: Forever. It is a level 60 raid for 20 players.',
        waypoint: '/way 89.0 32.0 Hyjal Summit',
      },
      {
        question: 'Where do you enter Barrow Deeps from Mount Hyjal?',
        answer: 'Go up the ramp in the northern part of the Tainted Foothills to enter Barrow Deeps. You can also enter this 10-player raid from Winterspring or through Blackmaw Hold in Azshara.',
      },
      {
        question: 'Do you have to fight the Hyjal Summit bosses in order?',
        answer: 'Hyjal Summit opens with a fight against an ancient guardian. After that, your raid can choose among several paths through the ruins above and below ground before taking on the final encounters.',
      },
    ],
    links: [
      { label: 'Winterspring map', href: '/forever/kalimdor/winterspring/' },
      { label: 'Azshara map', href: '/forever/kalimdor/azshara/' },
    ],
  }],
  ['/classic/eastern-kingdoms/searing-gorge/', {
    description: 'Reach Blackrock Depths in WoW Classic by taking the chains down inside Blackrock Mountain. The Shadowforge Key opens shortcuts inside.',
    answers: [
      {
        question: 'How do you reach the Blackrock Depths entrance in WoW Classic?',
        answer: 'Enter Blackrock Mountain from southwest Searing Gorge. Take the chain on your left down to the suspended central rock, then follow the stairs to the lower chain. At the bottom, take the tunnel on the right near Lothos Riftwaker and follow the quarry to the dungeon portal.',
      },
      {
        question: 'Do you need the Shadowforge Key to enter Blackrock Depths?',
        answer: 'Walk through the dungeon portal without a key. The Shadowforge Key is a reward from Dark Iron Legacy that opens locked gates and shortcuts inside Blackrock Depths.',
      },
    ],
    links: [
      { label: 'Burning Steppes map', href: '/classic/eastern-kingdoms/burning-steppes/' },
    ],
  }],
  ['/classic/kalimdor/desolace/', {
    description: 'Find Maraudon in the Valley of Spears in WoW Classic. Follow the orange or purple crystals, or use the Scepter of Celebras shortcut.',
    answers: [
      {
        question: 'Where is Maraudon in WoW Classic?',
        answer: 'Head to the Valley of Spears in western Desolace, north of Shadowprey Village and west of the Kodo Graveyard. Go through the large stone doors, then follow the orange crystals to Foulspore Cavern or the purple crystals to Wicked Grotto.',
      },
      {
        question: 'How do you take the shortcut to Inner Maraudon?',
        answer: 'Have a party member bring the Scepter of Celebras. Follow the middle passage from the entrance fork to the altar past the Spirit of Kolk. Use the scepter there to open a portal to Earth Song Falls, then continue to Princess Theradras.',
      },
    ],
    links: [
    ],
  }],
  ['/midnight/quelthalas/eversong-woods/silvermoon-city/', {
    description: 'Find Cuzolth for gear upgrades and Vaskarn for crest exchanges in Midnight. Both are near the Sanctum of Light in Silvermoon City.',
    answers: [
      {
        question: 'Where do you upgrade gear in Silvermoon City?',
        answer: 'Speak to Cuzolth at the Crest Exchange near the Sanctum of Light in WoW: Midnight. Look around 48.6, 61.7 on the Silvermoon City map.',
        waypoint: '/way #2393 48.6 61.7 Silvermoon gear upgrades',
      },
      {
        question: 'Where do you exchange crests in Silvermoon City?',
        answer: 'Speak to Vaskarn next to Cuzolth. In Midnight Season 2, complete Vaskarn’s Equipment Seminar and Upgrade Practicum to unlock crest exchanges.',
      },
      {
        question: 'Where is the Traveling Raven for Talebound rewards?',
        answer: 'In Retail, find the Traveling Raven outside the bank near the Silvermoon City Trading Post, around 49.5, 65.5. It shows the rewards unlocked by your Talebound achievements.',
        waypoint: '/way #2393 49.5 65.5 Traveling Raven',
      },
    ],
    links: [
      { label: 'Eversong Woods map', href: '/midnight/quelthalas/eversong-woods/' },
      { label: 'Talebound changes and rewards', href: '/news/talebound-december-11-hotfix/' },
    ],
  }],
  ['/forever/kalimdor/winterspring/', {
    description: 'Reach Barrow Deeps from Winterspring in WoW: Forever. Start at Everlook and head west toward the raid entrance near Lake Kel’Theril.',
    answers: [
      {
        question: 'Where do you enter Barrow Deeps from Winterspring?',
        answer: 'Fly to Everlook, then head west toward Lake Kel’Theril. Look for the entrance in the ruins by the lake. Barrow Deeps is a level 60 raid for 10 players, with other entrances in Mount Hyjal and Blackmaw Hold.',
      },
    ],
    links: [
      { label: 'Mount Hyjal raid approaches', href: '/forever/kalimdor/mount-hyjal/' },
    ],
  }],
  ['/forever/kalimdor/dustwallow-marsh/', {
    description: 'Find Onyxia’s Lair in the Wyrmbog in southern Dustwallow Marsh. Each player needs a Drakefire Amulet to enter the WoW: Forever raid.',
    answers: [
      {
        question: 'Where is Onyxia’s Lair in WoW: Forever?',
        answer: 'Head to the Wyrmbog in southern Dustwallow Marsh and look for the cave shaped like a dragon’s mouth. Onyxia’s Lair is a level 60 raid for 40 players.',
      },
      {
        question: 'How do you attune to Onyxia’s Lair in WoW: Forever?',
        answer: 'Carry the Drakefire Amulet in your bags. Alliance starts with Dragonkin Menace in Burning Steppes. Horde starts with Blood and Thunder in Badlands, then takes Warlord’s Command. Both questlines lead to General Drakkisath in Upper Blackrock Spire.',
      },
    ],
    links: [
    ],
  }],
]);
