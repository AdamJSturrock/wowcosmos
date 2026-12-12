export const rogueLevelCap = 90;

export const rogueTalentTiers = [
  {
    level: 15,
    theme: 'Stealth openers',
    talents: [
      { id: 'nightstalker', name: 'Nightstalker', use: 'Move faster in Stealth and hit harder with your opener. Use it to cross a room unseen and strike a priority target.' },
      { id: 'subterfuge', name: 'Subterfuge', use: 'Keep access to Stealth abilities briefly after combat breaks Stealth. Use the extra window for a follow-up opener.' },
      { id: 'shadow-focus', name: 'Shadow Focus', use: 'Spend less Energy on abilities used from Stealth. Keep more Energy for your next attack after opening or using Vanish.' },
    ],
  },
  {
    level: 30,
    theme: 'Pressure and disruption',
    talents: [
      { id: 'deadly-throw', name: 'Deadly Throw', use: 'Spend combo points on a ranged finisher that slows. With enough points, it can interrupt a cast when you cannot reach the target for Kick.' },
      { id: 'nerve-strike', name: 'Nerve Strike', use: 'Weaken an enemy’s attacks for a short time after Cheap Shot or Kidney Shot ends. Use the debuff to soften a dangerous enemy’s first swings after the stun.' },
      { id: 'combat-readiness', name: 'Combat Readiness', use: 'Build protection as repeated weapon hits land. Activate it when you expect sustained attacks, such as when a melee opponent commits to you.' },
    ],
  },
  {
    level: 45,
    theme: 'Survival',
    talents: [
      { id: 'cheat-death', name: 'Cheat Death', use: 'Survive an otherwise fatal hit when the effect is ready. It gives you a recovery window while learning a dangerous fight.' },
      { id: 'leeching-poison', name: 'Leeching Poison', use: 'Use a non-lethal poison that returns some health as you deal damage. It can help with steady damage during a long fight or solo pull.' },
      { id: 'elusiveness', name: 'Elusiveness', use: 'Extend Feint’s protection to other incoming damage. Press Feint before the hit you need to survive.' },
    ],
  },
  {
    level: 60,
    theme: 'Movement',
    talents: [
      { id: 'cloak-and-dagger', name: 'Cloak and Dagger', use: 'Open with Ambush, Cheap Shot or Garrote from farther away and move behind the target. Plan the gap close around access to your opener.' },
      { id: 'shadowstep', name: 'Shadowstep', use: 'Step behind an enemy or ally. Close the gap to a new target or reach a teammate standing in a safer place.' },
      { id: 'burst-of-speed', name: 'Burst of Speed', use: 'Spend Energy to clear slows and move faster. Use it to cross open ground when there is no target in a useful position.' },
    ],
  },
  {
    level: 75,
    theme: 'Crowd control',
    talents: [
      { id: 'prey-on-the-weak', name: 'Prey on the Weak', use: 'Make a target more vulnerable to damage during eligible Rogue control effects. Call your stun so allies can focus the same enemy.' },
      { id: 'paralytic-poison', name: 'Paralytic Poison', use: 'Apply a non-lethal poison that can stun once enough applications build up. It rewards staying on one target.' },
      { id: 'dirty-tricks', name: 'Dirty Tricks', use: 'Use Gouge and Blind without spending Energy. Your own poisons and bleeds can keep ticking without breaking those effects.' },
    ],
  },
  {
    level: 90,
    theme: 'Combo points',
    talents: [
      { id: 'shuriken-toss', name: 'Shuriken Toss', use: 'Build combo points at range. Use it when a mechanic or an opponent keeps you outside melee range.' },
      { id: 'marked-for-death', name: 'Marked for Death', use: 'Gain combo points immediately on the marked target. Its cooldown resets if that target dies while marked, which favors short-lived enemies.' },
      { id: 'anticipation', name: 'Anticipation', use: 'Bank excess combo points as charges and recover them after an offensive finisher. Keep building when you are close to the normal point cap.' },
    ],
  },
];
