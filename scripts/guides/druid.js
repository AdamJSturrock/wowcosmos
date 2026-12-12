export const druidTalentTiers = [
  {
    level: 15,
    theme: 'Movement',
    talents: [
      {
        id: 'feline-swiftness',
        name: 'Feline Swiftness',
        use: 'Move faster all the time. Useful when a fight calls for repeated small adjustments.',
      },
      {
        id: 'displacer-beast',
        name: 'Displacer Beast',
        use: 'Blink forward, shift into Cat Form, and gain a brief sprint. Plan to return to Bear Form if you are tanking.',
      },
      {
        id: 'wild-charge',
        name: 'Wild Charge',
        use: 'Use a movement ability that changes with your form. Charge a foe in Bear Form, leap behind one in Cat Form, or move to an ally while unshifted.',
      },
    ],
  },
  {
    level: 30,
    theme: 'Healing and survival',
    talents: [
      {
        id: 'yseras-gift',
        name: "Ysera's Gift",
        use: 'Heal yourself periodically. When you are at full health, the heal can go to an injured ally nearby.',
      },
      {
        id: 'renewal',
        name: 'Renewal',
        use: 'Restore a portion of your own maximum health immediately. Keep it for a predictable damage spike or a mistake.',
      },
      {
        id: 'cenarion-ward',
        name: 'Cenarion Ward',
        use: 'Place a ward on a friendly target. Their next damage triggers a short heal over time, so apply it before the damage arrives.',
      },
    ],
  },
  {
    level: 45,
    theme: 'Slows, roots, and knockback',
    talents: [
      {
        id: 'faerie-swarm',
        name: 'Faerie Swarm',
        use: 'Add a movement slow to Faerie Fire. Use it to keep a single susceptible enemy from catching up.',
      },
      {
        id: 'mass-entanglement',
        name: 'Mass Entanglement',
        use: 'Root your target and nearby enemies around it. Use it to hold a pack in place while your group moves.',
      },
      {
        id: 'typhoon',
        name: 'Typhoon',
        use: 'Knock back and daze enemies in front of you. Aim it to push enemies away from vulnerable allies or stop several susceptible casts at once.',
      },
    ],
  },
  {
    level: 60,
    theme: 'Specialization bonuses',
    talents: [
      {
        id: 'soul-of-the-forest',
        name: 'Soul of the Forest',
        use: 'Gain a passive benefit for your specialization. Balance can trigger a faster Eclipse transition, Feral finishers return Energy, Guardian Mangle generates extra Rage, and Restoration Swiftmend hastens the next spell.',
      },
      {
        id: 'incarnation',
        name: 'Incarnation',
        use: 'Activate an empowered form for your specialization. Use it for a planned burst of Eclipse damage, Feral attacks, Guardian abilities, or Tree of Life healing.',
      },
      {
        id: 'force-of-nature',
        name: 'Force of Nature',
        use: 'Spend charges to summon treants. Their job depends on your specialization, from attacking or rooting an enemy to taunting or healing.',
      },
    ],
  },
  {
    level: 75,
    theme: 'Group control',
    talents: [
      {
        id: 'disorienting-roar',
        name: 'Disorienting Roar',
        use: 'Briefly disorient nearby enemies. Coordinate it with your group when several enemies cast at once.',
      },
      {
        id: 'ursols-vortex',
        name: "Ursol's Vortex",
        use: 'Place a vortex that slows enemies. Each enemy is pulled back toward its center the first time it tries to leave.',
      },
      {
        id: 'mighty-bash',
        name: 'Mighty Bash',
        use: 'Stun one enemy at melee range. It works in any form and is useful when one dangerous target needs a dedicated stop.',
      },
    ],
  },
  {
    level: 90,
    theme: 'Damage and healing',
    talents: [
      {
        id: 'heart-of-the-wild',
        name: 'Heart of the Wild',
        use: 'Gain a passive boost to Stamina, Agility, and Intellect. Activate it for a window of stronger off-role abilities, such as emergency healing as Balance.',
      },
      {
        id: 'dream-of-cenarius',
        name: 'Dream of Cenarius',
        use: 'Link healing and damage in a way that depends on your specialization. Healing Touch boosts Balance Eclipse or Feral attacks, Guardian Mangle crits can enable an instant heal or combat resurrection, and Restoration Wrath can heal an ally.',
      },
      {
        id: 'natures-vigil',
        name: "Nature's Vigil",
        use: 'Boost damage and healing for a short window. Single-target damage and healing can also heal a nearby ally, and single-target heals can damage a nearby enemy.',
      },
    ],
  },
];

export const druidTalentGuide = {
  slug: 'druid-talents',
  title: 'Druid talent planner for Mists of Pandaria Classic',
  summary: 'Plan one Druid talent per row from level 15 to 90 and choose movement, crowd control, and cooldowns for your specialization and next encounter.',
  reviewed: '2026-12-12',
  sections: [
    {
      heading: 'Pick one talent as each row unlocks',
      paragraphs: [
        'Druids in Mists of Pandaria Classic 5.5.4 unlock a row at levels 15, 30, 45, 60, 75, and 90. Choose one of the three talents in each unlocked row. Balance, Feral, Guardian, and Restoration share the rows, and several level-60 and level-90 choices change behavior with your specialization.',
      ],
    },
    {
      heading: 'Choose movement and control for your next pull',
      paragraphs: [
        'Take Feline Swiftness for frequent movement or Displacer Beast to get clear of a hazard quickly. If you need to stay near your group while tanking, Bear Form Wild Charge moves you straight to a target. For a pack of casters, agree on who stops the first cast. Mighty Bash can cover one dangerous enemy. Ursol’s Vortex can help keep moving enemies together, and a well-aimed Typhoon can interrupt several enemies that are vulnerable to knockback.',
      ],
    },
    {
      heading: 'Match your strongest row to the damage pattern',
      paragraphs: [
        'For sustained Restoration healing, try Soul of the Forest and follow Swiftmend with Wild Growth when several allies are injured. Save Restoration Incarnation for a period of heavy group damage. As Guardian, use Incarnation for a planned add wave when faster attacks and taunts help establish control. If you play Feral and choose Dream of Cenarius, practice using an instant Healing Touch from Predatory Swiftness before applying an important bleed.',
        'At level 90, bring a Tome of the Clear Mind to change a selected talent in the game between fights. Agree on your control assignments and finish your changes before starting a Challenge Mode timer.',
      ],
    },
  ],
  related: ['classes', 'dungeons', 'challenge-modes'],
};
