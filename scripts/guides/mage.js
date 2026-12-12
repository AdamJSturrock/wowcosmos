export const mageTalentTiers = [
  {
    level: 15,
    theme: 'Casting on the move',
    talents: [
      { id: 'presence-of-mind', name: 'Presence of Mind', use: 'Make your next eligible cast-time Mage spell instant. Save it for one spell you need to land before moving.' },
      { id: 'blazing-speed', name: 'Blazing Speed', use: 'Suppress slows and sprint briefly. Take it when getting out of danger quickly matters more than continuing your cast.' },
      { id: 'ice-floes', name: 'Ice Floes', use: 'Spend a charge to move during a short cast or channel. Use it as you change position without dropping a spell.' },
    ],
  },
  {
    level: 30,
    theme: 'Damage protection',
    talents: [
      { id: 'temporal-shield', name: 'Temporal Shield', use: 'Take less damage for a short window and recover damage taken in that window through healing afterward. Activate it just before a predictable hit.' },
      { id: 'flameglow', name: 'Flameglow', use: 'Passively absorb a small amount from each incoming attack. It is most useful when you expect repeated smaller hits.' },
      { id: 'ice-barrier', name: 'Ice Barrier', use: 'Put up an absorb shield before you take damage. Hits do not push back your casting while the shield holds.' },
    ],
  },
  {
    level: 45,
    theme: 'Crowd control',
    talents: [
      { id: 'ring-of-frost', name: 'Ring of Frost', use: 'Set a ring on the ground that freezes enemies that enter it. Place it where enemies are about to move.' },
      { id: 'ice-ward', name: 'Ice Ward', use: 'Ward a friendly target so an enemy hit on them roots nearby enemies. Use it on the party member that the pack is about to reach.' },
      { id: 'frostjaw', name: 'Frostjaw', use: 'Cast a silence and root on one target. Use it on a susceptible caster you want to keep in place.' },
    ],
  },
  {
    level: 60,
    theme: 'Emergency defensives',
    talents: [
      { id: 'greater-invisibility', name: 'Greater Invisibility', use: 'Replace Invisibility with an instant escape that removes up to two damage-over-time effects. It also cuts incoming damage while active and briefly after you reappear.' },
      { id: 'cauterize', name: 'Cauterize', use: 'Survive a lethal hit when the talent is ready, then take burning damage. Plan to heal or use a defensive during the recovery window.' },
      { id: 'cold-snap', name: 'Cold Snap', use: 'Heal yourself and refresh Ice Block, Frost Nova and Cone of Cold. Use it when a second Ice Block or root would help you survive.' },
    ],
  },
  {
    level: 75,
    theme: 'Mage bombs',
    talents: [
      { id: 'nether-tempest', name: 'Nether Tempest', use: 'Apply a damage-over-time spell whose ticks also hit a nearby enemy when one is in range. Try it when several enemies live long enough for the ticks to add up.' },
      { id: 'living-bomb', name: 'Living Bomb', use: 'Deal damage over time before the target explodes when the effect expires or the target dies. You can keep it on up to three targets.' },
      { id: 'frost-bomb', name: 'Frost Bomb', use: 'Plant a delayed blast that damages and slows clustered enemies. Use it where the pack will still be together when it goes off.' },
    ],
  },
  {
    level: 90,
    theme: 'Damage and mana',
    talents: [
      { id: 'invocation', name: 'Invocation', use: 'Shorten Evocation and remove its cooldown. Finishing the channel grants a spell damage buff that reduces passive mana regeneration while active.' },
      { id: 'rune-of-power', name: 'Rune of Power', use: 'Replace Evocation with a ground rune that increases your damage and mana regeneration while you stay near it. Reposition the rune when the fight shifts.' },
      { id: 'incanters-ward', name: "Incanter's Ward", use: 'Cast a shield that returns mana as it absorbs damage. When the ward ends, the spell damage bonus scales with the amount it absorbed.' },
    ],
  },
];

export const mageTalentGuide = {
  slug: 'mage-talents',
  title: 'Mage talent planner for Mists of Pandaria Classic',
  summary: 'Compare all 18 Mage talents for Arcane, Fire and Frost in Mists Classic 5.5.4. Plan movement, defensives and Mage Bomb choices, then share your build.',
  reviewed: '2026-12-12',
  sections: [
    {
      heading: 'Choose talents as you level',
      paragraphs: [
        'Arcane, Fire and Frost share the same six talent rows. You get one choice at level 15 and unlock one more row every 15 levels through 90. Select your current level to plan what you can take now.',
        'For questing, try Ice Floes when you need to move while casting, or Blazing Speed when putting distance between you and an enemy matters most. Ice Barrier can help you start a pull with protection already in place.',
      ],
    },
    {
      heading: 'Pick a bomb for the pull',
      paragraphs: [
        'With a few long-lived targets, compare Living Bomb’s sustained damage and Nether Tempest’s splash. When a tank holds a crowded pack together long enough for a delayed blast, try Frost Bomb. In a Challenge Mode, pick for the pulls where your group needs the most help.',
      ],
    },
    {
      heading: 'Plan your level 90 upkeep',
      paragraphs: [
        'For Arcane, start by testing Rune of Power where you have a reliable casting position. Put a rune near your next safe spot when you know you will have to move. If you play Fire or Frost and can find time to finish Evocation, Invocation lets you keep its damage buff as you move between positions.',
        'Incanter’s Ward can make sense when you know a hit is coming and can time the absorb. Compare your spell damage and lost casting time over a few matching pulls before you commit to a choice.',
      ],
    },
    {
      heading: 'Share the plan',
      paragraphs: [
        'Copy the planner link to share the level and talents you selected. Open your Mage’s talent pane in game to apply them and manage your specialization and glyphs.',
      ],
    },
  ],
  related: ['classes', 'dungeons', 'challenge-modes'],
};
