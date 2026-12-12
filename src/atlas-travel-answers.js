export const atlasTravelAnswers = new Map([
  ['/midnight/quelthalas/harandar/', {
    description: 'Find the Harandar portal in WoW: Midnight. Enter through Fairbreeze Village during the campaign and return through Silvermoon City after unlocking its portal.',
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
      { label: 'The Root Cause quest on Wowhead', href: 'https://www.wowhead.com/quest=86899/the-root-cause' },
      { label: 'Harandar portal discussion on the WoW forums', href: 'https://us.forums.blizzard.com/en/wow/t/how-to-get-to-harandar-from-silvermoon/2259288/18' },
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
      { label: 'The Voidspire raid overview on Wowhead', href: 'https://www.wowhead.com/guide/midnight/raids/the-voidspire-overview-location-rewards-bosses' },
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
        question: 'Where can you enter Barrow Deeps?',
        answer: 'Barrow Deeps is a level 60 raid for 10 players with entrances in Mount Hyjal, Winterspring, and Blackmaw Hold.',
      },
    ],
    links: [
      { label: 'Winterspring map', href: '/forever/kalimdor/winterspring/' },
      { label: 'Blizzard’s Forever raid announcement', href: 'https://worldofwarcraft.blizzard.com/en-gb/news/24320506/world-of-warcraft-forever-raids-go-live-december-9' },
      { label: 'Blizzard’s Forever panel recap', href: 'https://worldofwarcraft.blizzard.com/en-us/news/24303862/world-of-warcraft-forever-whats-next' },
      { label: 'Hyjal Summit raid overview on Wowhead', href: 'https://www.wowhead.com/forever/guide/raids/hyjal-summit-overview' },
    ],
  }],
]);
