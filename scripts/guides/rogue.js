export const rogueTalentGuide = {
  slug: 'rogue-talents',
  title: 'Rogue talent planner for Mists of Pandaria Classic',
  summary: 'Choose one Rogue talent at each unlocked level tier. Compare all 18 choices for Assassination, Combat or Subtlety and share a link to your plan.',
  reviewed: '2026-12-12',
  checklist: [
    'Choose your current level and select one talent in each unlocked row.',
    'Pick the talent that addresses the mechanic or movement you expect.',
    'Share your plan and select the same talents in your in-game talent pane.',
  ],
  sections: [
    {
      heading: 'Plan talents as you level',
      paragraphs: [
        'Assassination, Combat and Subtlety use the same six talent rows in Mists Classic. You choose one talent at level 15 and unlock another row every 15 levels through 90. Set your current level to see what you can use today, or keep it at 90 to compare the full set.',
      ],
    },
    {
      heading: 'Pick for the problem in front of you',
      paragraphs: [
        'If boss damage keeps catching you, consider Elusiveness and bind Feint where you can hit it before damage lands. If you keep losing attacks when a target moves away, compare Shadowstep with Burst of Speed. In a dungeon, check whether your party needs help controlling a dangerous enemy before choosing between damage and control options at higher tiers.',
        'On a target dummy, compare Anticipation with Marked for Death. Look for wasted combo points with the first choice and test where you can deliberately spend the immediate points with the second. If a new choice does not solve a problem you keep running into, there is little reason to change it before the next pull.',
      ],
    },
    {
      heading: 'Choose a talent for your next run',
      table: {
        caption: 'Rogue talent choices by the problem you need to solve',
        columns: ['Situation', 'Choices to compare', 'What to test'],
        rows: [
          ['Predictable incoming damage', 'Elusiveness and Cheat Death', 'Use Feint before the next scheduled hit with Elusiveness. Use Cheat Death if you need insurance against a lethal mistake.'],
          ['Repeated target swaps', 'Shadowstep and Burst of Speed', 'Use Shadowstep to reconnect to a target. Compare Burst of Speed when you need to cover open ground or break a movement slow.'],
          ['Short-lived dungeon adds', 'Marked for Death and Anticipation', 'Try Marked for Death on an add the group will kill quickly. Compare point overflow with Anticipation on longer fights.'],
        ],
      },
      links: [
        ['Pandaria Challenge Mode pull planning', '/guides/mop-classic/challenge-modes/'],
        ['Practice in the Proving Grounds', '/guides/mop-classic/proving-grounds/'],
      ],
    },
    {
      heading: 'Share a build and apply it in game',
      paragraphs: [
        'Copy the planner link to send a friend your chosen level and talents. Open the in-game talent pane and select the same choices when the rows are unlocked. Choose your specialization and glyphs in game.',
      ],
    },
  ],
  related: ['classes', 'dungeons', 'challenge-modes'],
};
