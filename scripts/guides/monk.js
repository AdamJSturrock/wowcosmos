export const monkTalentTiers = [
  {
    level: 15,
    theme: 'Movement',
    talents: [
      {
        id: 'celerity',
        name: 'Celerity',
        use: 'Carry an extra charge of Roll or Chi Torpedo and recover each charge 5 seconds sooner. Useful when you need several quick moves in a row.',
      },
      {
        id: 'tigers-lust',
        name: "Tiger's Lust",
        use: 'Free yourself or an ally from roots and slows, then give that player 70% extra movement speed for 6 seconds.',
      },
      {
        id: 'momentum',
        name: 'Momentum',
        use: 'Keep moving faster after Roll or Chi Torpedo. Each use adds a 25% speed boost for 10 seconds, with room for two stacks.',
      },
    ],
  },
  {
    level: 30,
    theme: 'Damage and healing',
    talents: [
      {
        id: 'chi-wave',
        name: 'Chi Wave',
        use: 'Send a bounce between nearby targets. It hurts enemies, heals allies and looks for injured players when it needs a friendly target.',
      },
      {
        id: 'zen-sphere',
        name: 'Zen Sphere',
        use: 'Place a sphere on an ally to heal them and hurt a nearby enemy over time. It bursts on expiration, dispel or low health, affecting nearby allies and enemies.',
      },
      {
        id: 'chi-burst',
        name: 'Chi Burst',
        use: 'Aim a 40-yard line through the group. It heals you and allies in the line while damaging enemies in its path.',
      },
    ],
  },
  {
    level: 45,
    theme: 'Chi and other resources',
    talents: [
      {
        id: 'power-strikes',
        name: 'Power Strikes',
        use: 'Every 20 seconds, the next eligible generator gives 1 extra Chi. At full Chi, it leaves a sphere you can pick up after spending some.',
      },
      {
        id: 'ascension',
        name: 'Ascension',
        use: 'Hold 1 extra Chi. Mistweaver gets 15% more maximum mana, while Brewmaster and Windwalker gain 15% faster Energy regeneration.',
      },
      {
        id: 'chi-brew',
        name: 'Chi Brew',
        use: 'Use one of two charges for 2 Chi. Each use also gives 5 stacks of Elusive Brew to Brewmaster, 2 stacks of Mana Tea to Mistweaver, or 2 stacks of Tigereye Brew to Windwalker.',
      },
    ],
  },
  {
    level: 60,
    theme: 'Crowd control',
    talents: [
      {
        id: 'ring-of-peace',
        name: 'Ring of Peace',
        use: 'Place a ring around a friendly target to silence and disarm enemies inside. Further harmful actions in the ring can trigger the appropriate control again.',
      },
      {
        id: 'charging-ox-wave',
        name: 'Charging Ox Wave',
        use: 'Aim a stun down a 30-yard line in front of you. Useful when enemies are lined up or you cannot reach the pack in melee.',
      },
      {
        id: 'leg-sweep',
        name: 'Leg Sweep',
        use: 'Stun enemies near you for 5 seconds. Move into the middle of a pack to catch several targets at once.',
      },
    ],
  },
  {
    level: 75,
    theme: 'Personal defence',
    talents: [
      {
        id: 'healing-elixirs',
        name: 'Healing Elixirs',
        use: 'Recover 15% of your maximum health when you drink an eligible brew or tea while injured, or when a hit drops you below 35% health. The heal can trigger every 18 seconds.',
      },
      {
        id: 'dampen-harm',
        name: 'Dampen Harm',
        use: 'Prepare for up to three large hits within 45 seconds. It halves each hit worth at least 20% of your maximum health and can be activated while stunned.',
      },
      {
        id: 'diffuse-magic',
        name: 'Diffuse Magic',
        use: 'Take 90% less spell damage for 6 seconds and clear harmful magic effects. It sends effects back to their original caster when possible.',
      },
    ],
  },
  {
    level: 90,
    theme: 'Area effects and burst',
    talents: [
      {
        id: 'rushing-jade-wind',
        name: 'Rushing Jade Wind',
        use: 'Replace Spinning Crane Kick with a moving storm around you that keeps damaging nearby enemies while you use other abilities. Mistweaver also heals allies in reach.',
      },
      {
        id: 'invoke-xuen-the-white-tiger',
        name: 'Invoke Xuen, the White Tiger',
        use: 'Summon Xuen for 45 seconds to attack and zap nearby enemies. He can taunt for Brewmaster, and his damage can trigger healing through Mistweaver’s Eminence.',
      },
      {
        id: 'chi-torpedo',
        name: 'Chi Torpedo',
        use: 'Replace Roll with a longer dash that heals allies and injures enemies along the route. Pair it with Celerity for another charge.',
      },
    ],
  },
];

export const monkTalentGuide = {
  slug: 'monk-talents',
  title: 'Monk Talent Planner for Mists of Pandaria Classic',
  summary: 'Plan all six Monk talent choices for Brewmaster, Mistweaver or Windwalker in Mists of Pandaria Classic 5.5.4.',
  reviewed: '2026-12-12',
  sections: [
    {
      heading: 'Build one row at a time',
      paragraphs: [
        'All three Monk specializations share the same six talent rows. Pick one talent each at levels 15, 30, 45, 60, 75 and 90. If you are leveling, plan the rows you can use now first. At level 90, carry a Tome of the Clear Mind so you can change a talent out of combat when the next encounter calls for it.',
      ],
    },
    {
      heading: 'Match your defence and control to the pull',
      paragraphs: [
        'For a Brewmaster pulling a close pack, plan Leg Sweep when dangerous enemies can be stunned. If a fight threatens you with a few heavy hits, line up Dampen Harm beforehand. Use Diffuse Magic when there is a short burst of spell damage or a harmful magic effect to clear. If you summon Xuen as a Brewmaster, account for his taunt before the pull.',
      ],
    },
    {
      heading: 'Choose how to heal the group',
      paragraphs: [
        'For a Mistweaver, use Chi Brew when you need Chi ready for a burst of Uplift healing and want to build Mana Tea for later. Rushing Jade Wind fits groups that stay close to you. For a group that lines up briefly and then spreads, aim Chi Burst through allies or plan Celerity with Chi Torpedo. Keep a movement charge in reserve if you need to leave the stack soon.',
      ],
    },
    {
      heading: 'Choose between a priority target and enemy packs',
      paragraphs: [
        'For a Windwalker, use Xuen when one priority target needs concentrated damage. Use Rushing Jade Wind when packs stay near you long enough for repeated hits. Align Chi Burst with a lane of enemies, and use Tiger’s Lust when an ally needs a root or slow cleared.',
      ],
    },
  ],
  related: ['classes', 'dungeons', 'challenge-modes'],
};
