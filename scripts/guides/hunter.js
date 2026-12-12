export const hunterTalentTiers = [
  {
    level: 15,
    theme: 'Disengage and mobility',
    talents: [
      { id: 'posthaste', name: 'Posthaste', use: 'Disengage clears movement restrictions and speeds you up. Use it when the space you need to reach is farther away than the leap itself.' },
      { id: 'narrow-escape', name: 'Narrow Escape', use: 'Disengage roots enemies near the spot you leave. Use it to break away from melee attackers without dragging them farther into the room.' },
      { id: 'crouching-tiger-hidden-chimera', name: 'Crouching Tiger, Hidden Chimera', use: 'Shortens the cooldowns of Disengage and Deterrence. Choose it when movement or damage is likely to call for those buttons several times.' },
    ],
  },
  {
    level: 30,
    theme: 'Crowd control',
    talents: [
      { id: 'binding-shot', name: 'Binding Shot', use: 'Tethers enemies near the arrow. They are stunned if they move far enough away. Place it where a moving pack will cross the tether’s edge.' },
      { id: 'wyvern-sting', name: 'Wyvern Sting', use: 'Puts one target to sleep until it takes damage or the effect expires. Mark the target before the pull so the group keeps damage away from it.' },
      { id: 'intimidation', name: 'Intimidation', use: 'Orders your pet to stun one target. Have it nearby before an enemy you can stun begins a dangerous cast.' },
    ],
  },
  {
    level: 45,
    theme: 'Damage reduction and healing',
    talents: [
      { id: 'exhilaration', name: 'Exhilaration', use: 'Heals you and restores your active pet to full health. Save it to recover after a hit or to rescue a pet under pressure.' },
      { id: 'aspect-of-the-iron-hawk', name: 'Aspect of the Iron Hawk', use: 'Replaces Aspect of the Hawk with a version that also reduces damage you take. Activate it before a fight with repeated incoming damage.' },
      { id: 'spirit-bond', name: 'Spirit Bond', use: 'Periodically heals you and your pet while the pet is active. It helps when routine damage takes a little health from both of you on each pull.' },
    ],
  },
  {
    level: 60,
    theme: 'Focus management',
    talents: [
      { id: 'fervor', name: 'Fervor', use: 'Gives you and your pet Focus up front and restores more over time. Spend some Focus first so the immediate gain has room.' },
      { id: 'dire-beast', name: 'Dire Beast', use: 'Calls an extra beast whose attacks return Focus to you. Use it on an enemy that will stay in reach long enough for those attacks to land.' },
      { id: 'thrill-of-the-hunt', name: 'Thrill of the Hunt', use: 'Focus-spending attacks can make your next few Arcane Shots or Multi-Shots cheaper. Watch for the proc before committing to a burst of Multi-Shots.' },
    ],
  },
  {
    level: 75,
    theme: 'Pet and summoned damage',
    talents: [
      { id: 'a-murder-of-crows', name: 'A Murder of Crows', use: 'Sends a flock to damage one enemy over time. Save enough Focus for it and pick a target likely to live through the effect.' },
      { id: 'blink-strikes', name: 'Blink Strikes', use: 'Strengthens your pet’s basic attacks and lets it teleport to distant targets. It helps when an add needs attention before your pet could run there.' },
      { id: 'lynx-rush', name: 'Lynx Rush', use: 'Your pet rushes between nearby targets and applies stacking bleeds. Start with your pet close to the enemies you want it to reach.' },
    ],
  },
  {
    level: 90,
    theme: 'Priority damage and cleave',
    talents: [
      { id: 'glaive-toss', name: 'Glaive Toss', use: 'Sends glaives out and back, damaging and slowing enemies in their path. Aim at the enemy you most need to damage and line up any others between you.' },
      { id: 'powershot', name: 'Powershot', use: 'Winds up a shot that damages and knocks back enemies in its line. Use the push to create space and aim away from extra packs.' },
      { id: 'barrage', name: 'Barrage', use: 'Channels a spread of shots in front of you while you move. Turn the cone away from enemies your group has not pulled.' },
    ],
  },
];

export const hunterTalentGuide = {
  slug: 'hunter-talents',
  title: 'Hunter Talent Planner for Mists of Pandaria Classic',
  summary: 'Compare all 18 Hunter talents in patch 5.5.4. Plan your movement, crowd control, Focus, and pet damage from level 15 to 90.',
  reviewed: '2026-12-12',
  sections: [
    {
      heading: 'Choose one talent at each unlocked row',
      paragraphs: [
        'Beast Mastery, Marksmanship, and Survival use the same six talent rows in Mists of Pandaria Classic. A new row opens every 15 levels. Set your level before choosing talents if you want a plan you can play today.',
      ],
    },
    {
      heading: 'Plan for movement, control, and pet uptime',
      paragraphs: [
        'Start with the job your group needs. If you have to cross the room after a slow, compare Posthaste with having Disengage available sooner. If a pack needs control as it moves, set up Binding Shot where the enemies will leave the tether. Wyvern Sting is an option when the group wants to leave one enemy alone.',
        'If your pet spends too much time traveling between priority adds, test Blink Strikes. If you can spend the fight attacking one target, compare that with A Murder of Crows and make sure you have Focus to use it when planned.',
      ],
    },
    {
      heading: 'Practice the level 90 shot before your run',
      paragraphs: [
        'Try Glaive Toss with one priority target and something standing in its path. Use Barrage on a safe pack to learn how wide the cone is. If you bring Powershot for its knockback, agree with the tank on which direction to push enemies.',
        'Share the planner link with your group or use it as a reference while selecting the same talents in the game’s talent pane.',
      ],
    },
  ],
  related: ['classes', 'dungeons', 'challenge-modes'],
};
