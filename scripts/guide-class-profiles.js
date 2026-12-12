const druid = [
  ['Balance', 'damage', 'ranged', 'Build Astral Power with nature and arcane spells, then spend it on a priority target or a pack.', 'Keep Moonfire and Sunfire up while shifting between single-target and area damage.'],
  ['Feral', 'damage', 'melee', 'Use Cat Form, energy and combo points to deal damage through bleeds.', 'On one enemy, practice maintaining Rip without running out of energy for your next action.'],
  ['Guardian', 'tank', 'melee', 'Use Bear Form to hold groups and spend rage on physical mitigation or recovery.', 'Use Ironfur before several enemies start swinging. Save a recovery button for the hits that get through.'],
  ['Restoration', 'healer', 'flexible', 'Layer healing over time on allies before expected damage.', 'Apply Rejuvenation to allies before a group hit and save Swiftmend for a target that drops quickly.'],
];

const hunter = [
  ['Beast Mastery', 'damage', 'ranged', 'Attack on the move while your pets do much of the damage.', 'Bind pet attack and pet follow. Swap targets on a dummy without leaving your pet on the previous target.'],
  ['Marksmanship', 'damage', 'ranged', 'Line up long-range shots and use movement windows to stay on target.', 'Plan a spot where you can finish Aimed Shot safely before moving again.'],
  ['Survival', 'damage', 'melee', 'Fight beside your pet with melee attacks and Wildfire Bomb.', 'Practice using Wildfire Bomb on a stack without reaching for it when you need to interrupt.'],
];

const mage = [
  ['Arcane', 'damage', 'ranged', 'Build Arcane Charges and spend them through Arcane Barrage.', 'Watch how your Arcane Charges change while moving between a burst window and a steady casting rhythm.'],
  ['Fire', 'damage', 'ranged', 'Turn critical strikes into instant Pyroblasts and concentrate damage into Combustion.', 'Practice converting Heating Up into Hot Streak without having to stop and read the proc.'],
  ['Frost', 'damage', 'ranged', 'Slow enemies and arrange your spells around frozen-target damage.', 'Use slows to keep an enemy out of melee while continuing to cast.'],
];

const paladin = [
  ['Holy', 'healer', 'flexible', 'Use Holy Shock and Beacon of Light to keep a priority ally alive while responding to group damage.', 'Set your Beacon before a pull and bind an instant heal where you can press it while moving.'],
  ['Protection', 'tank', 'melee', 'Hold packs with a shield and protect the group with interrupts and blessings.', 'Practice opening a pack with Avenger’s Shield, then use Shield of the Righteous as enemies reach you.'],
  ['Retribution', 'damage', 'melee', 'Build Holy Power and spend it on finishers while carrying strong group utility.', 'Switch between a single-target spender and Divine Storm as enemy counts change.'],
];

const priest = [
  ['Discipline', 'healer', 'ranged', 'Apply Atonement before a hit so damage you deal can heal allies.', 'Shield an ally ahead of damage, then use offensive spells while Atonement is active.'],
  ['Holy', 'healer', 'ranged', 'Reach for different direct heals and Holy Words as targets drop.', 'Use a fast single-target heal for emergencies and plan a group heal for predictable party damage.'],
  ['Shadow', 'damage', 'ranged', 'Maintain damage-over-time spells and spend Insanity on Shadow Word: Madness.', 'Practice moving without letting your main effects expire on the target.'],
];

const rogue = [
  ['Assassination', 'damage', 'melee', 'Use poisons and bleeds to wear targets down, with damage building over time.', 'Maintain Garrote and Rupture on a training target while keeping resources for a required Kick.'],
  ['Outlaw', 'damage', 'melee', 'Use weapon attacks and quick finishers, with Blade Flurry for nearby enemies.', 'Practice moving into cleave range before switching Blade Flurry on.'],
  ['Subtlety', 'damage', 'melee', 'Build short burst windows around stealth attacks and Shadow Dance.', 'Enter a burst window with enough energy to use its full duration.'],
];

const shaman = [
  ['Elemental', 'damage', 'ranged', 'Use lightning and lava at range, with different spells for one target and several.', 'Maintain Flame Shock and fit a cast into the time before you need to move.'],
  ['Enhancement', 'damage', 'melee', 'Combine weapon strikes with elemental spells powered by Maelstrom Weapon.', 'Watch your Maelstrom Weapon stacks while staying in range of the target.'],
  ['Restoration', 'healer', 'ranged', 'Use direct heals and totems, with tools for allies who stand close together.', 'Place a healing totem or use Chain Heal when allies can benefit together.'],
];

const warlock = [
  ['Affliction', 'damage', 'ranged', 'Maintain several damage-over-time effects and plan around enemies that live long enough for them to work.', 'Practice keeping your effects active on two targets without refreshing everything at once.'],
  ['Demonology', 'damage', 'ranged', 'Generate and spend Soul Shards to bring more demons into the fight.', 'Start with your combat pet summoned and practice your next summon window on a dummy.'],
  ['Destruction', 'damage', 'ranged', 'Deliver large chaos and fire hits with longer casts.', 'Choose a safe casting spot before committing to a long cast and use shorter actions when you must move.'],
];

const warrior = [
  ['Arms', 'damage', 'melee', 'Fight with a two-handed weapon and use deliberate high-impact strikes.', 'Build a rhythm around Mortal Strike, then keep attacking through the Execute phase.'],
  ['Fury', 'damage', 'melee', 'Dual-wield and use fast attacks to keep Enrage going.', 'Practice spending rage on Rampage before you reach maximum rage.'],
  ['Protection', 'tank', 'melee', 'Use a shield, rage and blocks to make incoming physical hits easier to heal.', 'Set up Shield Block before a heavy physical hit and keep a separate defensive ready.'],
];

const coreClasses = {
  Druid: ['#ff9d5b', druid],
  Hunter: ['#b1d887', hunter],
  Mage: ['#83def0', mage],
  Paladin: ['#f6a9cc', paladin],
  Priest: ['#e8e5ef', priest],
  Rogue: ['#f8e17a', rogue],
  Shaman: ['#76aefd', shaman],
  Warlock: ['#b2a3ee', warlock],
  Warrior: ['#d1a989', warrior],
};

const laterClasses = {
  'Death Knight': ['#ff8991', [
    ['Blood', 'tank', 'melee', 'Use Death Strike to recover after taking a heavy hit.', 'Keep runic power available for an incoming burst instead of spending it at full health.'],
    ['Frost', 'damage', 'melee', 'Use weapon strikes and frost attacks to convert runes and runic power into damage.', 'Alternate between rune spenders and runic power spenders before either resource sits full.'],
    ['Unholy', 'damage', 'melee', 'Fight alongside a ghoul and build pressure with diseases and summons.', 'Set up your pet and disease before committing your main cooldowns.'],
  ]],
  Monk: ['#7ee4bc', [
    ['Brewmaster', 'tank', 'melee', 'Spread part of incoming damage over time with Stagger and clear part of it with Purifying Brew.', 'Watch your Stagger level through a heavy pull and use Purifying Brew when there is damage to clear.'],
    ['Mistweaver', 'healer', 'flexible', 'Use mists for direct or group healing, with builds that can mix in melee attacks.', 'Practice healing an ally from a safe spot before trying to keep up with a moving melee group.'],
    ['Windwalker', 'damage', 'melee', 'Spend energy and Chi on varied attacks, including the Fists of Fury channel.', 'Pick a moment when a pack will stay in front of you through the full channel.'],
  ]],
};

const retailClasses = {
  ...coreClasses,
  ...laterClasses,
  'Demon Hunter': ['#dca5f3', [
    ['Devourer', 'damage', 'mid-range', 'Harvest souls with Void attacks at mid-range and spend them in Void Metamorphosis.', 'Find a position close enough to attack with room to finish Collapsing Star before moving.'],
    ['Havoc', 'damage', 'melee', 'Use fast glaive strikes, Eye Beam and high movement to stay on targets.', 'Practice using a movement ability without landing outside melee range or in another enemy pack.'],
    ['Vengeance', 'tank', 'melee', 'Use mobility, mitigation and sigils to gather and control packs.', 'Drop a sigil where enemies are about to stand, then settle the pack before your group commits its attacks.'],
  ]],
  Evoker: ['#7ed6c7', [
    ['Augmentation', 'damage', 'mid-range', 'Deal damage while making allies stronger through buffs such as Ebon Might.', 'Watch which allies are in range when you apply a buff and plan it around their burst window.'],
    ['Devastation', 'damage', 'mid-range', 'Use empowered breaths and Essence spenders to deal damage in short windows.', 'Try different empower ranks on a dummy, then practice releasing one before you have to move.'],
    ['Preservation', 'healer', 'mid-range', 'Use position-sensitive healing, empowered spells and Echo for follow-up heals.', 'Stand where your intended allies are in range, then use Echo before the heal you want to copy.'],
  ]],
};

const classicFeral = [
  ['Feral Combat (bear)', 'tank', 'melee', 'Build a bear tank within the Feral Combat tree and use rage to keep enemies on you.', 'Start with Bear Form, then practice picking up a loose enemy without leaving the rest of the pack.'],
  ['Feral Combat (cat)', 'damage', 'melee', 'Build a cat within the Feral Combat tree and spend combo points on finishers.', 'Use Cat Form to practice building and spending combo points while maintaining Rip.'],
];

const combatRogue = ['Combat', 'damage', 'melee', 'Fight with sustained weapon attacks and use Blade Flurry to handle nearby enemies.', 'Build enough combo points to keep Slice and Dice active during a longer fight.'];
const classicSubtlety = ['Subtlety', 'damage', 'melee', 'Build around stealth, positional attacks and control.', 'Practice a stealth opener and keep an escape or control button available for the enemy’s reply.'];
const classicDiscipline = ['Discipline', 'healer', 'ranged', 'Use shields and support talents alongside your Priest healing spells.', 'Pre-shield before predictable damage and follow with a direct heal if the shield falls early.'];
const classicRestoration = ['Restoration', 'healer', 'flexible', 'Use mana-conscious healing with Rejuvenation, Regrowth and other nature spells.', 'Track which ally still has a heal ticking before spending mana on another cast.'];
const classicRetribution = ['Retribution', 'damage', 'melee', 'Fight with a two-handed weapon, Seals and Judgement, with blessings for the group.', 'Set your Seal before combat and watch which buffs your party needs after a resurrection.'];
const classicFury = ['Fury', 'damage', 'melee', 'Spend rage on sustained weapon damage while keeping enough room on the threat meter.', 'Watch threat as you open on a target and let the tank establish control before committing.'];
const classicProtection = ['Protection', 'tank', 'melee', 'Use a shield and rage to build threat and manage incoming blows.', 'Practice swapping to a loose target, taunting it and rebuilding threat before returning to your main target.'];
const classicArcane = ['Arcane', 'damage', 'ranged', 'Manage mana and use Arcane effects to strengthen subsequent casts.', 'Compare how long you can keep casting at full pace with the time you recover from a cheaper spell sequence.'];
const classicFire = ['Fire', 'damage', 'ranged', 'Build around hard-hitting fire spells and critical strikes.', 'Practice finishing a cast before the enemy reaches you, then make space for the next one.'];
const classicDemonology = ['Demonology', 'damage', 'ranged', 'Build around a stronger demon companion and spells that complement it.', 'Set pet attack and follow binds so it can change targets without pulling another pack.'];

const classicSpecs = {
  Druid: [
    ['Balance', 'damage', 'ranged', 'Use Moonfire and other nature or arcane spells from range.', 'Set up at range and leave enough mana to respond if a second enemy joins.'],
    ...classicFeral,
    classicRestoration,
  ],
  Mage: [classicArcane, classicFire, mage[2]],
  Priest: [classicDiscipline, priest[1], ['Shadow', 'damage', 'ranged', 'Use damage-over-time spells and Shadow Form to deal ranged spell damage.', 'Track Shadow Word: Pain and keep enough mana for the next fight.']],
  Rogue: [rogue[0], combatRogue, classicSubtlety],
  Warlock: [warlock[0], classicDemonology, warlock[2]],
  Warrior: [warrior[0], classicFury, classicProtection],
};

const tbcSpecs = {
  ...classicSpecs,
  Hunter: [
    hunter[0],
    ['Marksmanship', 'damage', 'ranged', 'Develop stronger ranged weapon attacks and party support through Trueshot Aura.', 'Watch your ranged auto-shot timing between other shots.'],
    ['Survival', 'damage', 'ranged', 'Combine ranged attacks and traps, with a raid-support path through Expose Weakness.', 'Place Freezing Trap for crowd control and fight far enough away to keep the trapped enemy safe.'],
  ],
  Paladin: [
    ['Holy', 'healer', 'ranged', 'Use direct heals and blessings to keep priority allies alive.', 'Practice alternating efficient casts with Holy Light when the tank takes larger hits.'],
    ['Protection', 'tank', 'melee', 'Use Holy Shield and Consecration to hold packs near you.', 'Place Consecration where the tanked enemies will stop, leaving any crowd-controlled target outside it.'],
    classicRetribution,
  ],
  Priest: [classicDiscipline, ['Holy', 'healer', 'ranged', 'Choose direct or group heals based on the size and timing of incoming damage.', 'Practice a fast emergency heal alongside an efficient cast for steady damage.'], classicSpecs.Priest[2]],
  Shaman: [
    ['Elemental', 'damage', 'ranged', 'Use Lightning Bolt and Chain Lightning, with totems that can support your party.', 'Use the faster or multi-target cast only when you have enough mana for the pull ahead.'],
    ['Enhancement', 'damage', 'melee', 'Use weapon strikes, imbues and totems to support a melee group.', 'Check your weapon imbues and put the right totems within your party’s range.'],
    ['Restoration', 'healer', 'ranged', 'Heal clustered allies with Chain Heal and use totems to support a longer fight.', 'Aim Chain Heal at an injured ally close to other injured group members.'],
  ],
};

const foreverSpecs = {
  ...tbcSpecs,
  Hunter: [
    hunter[0],
    ['Marksmanship', 'damage', 'ranged', 'Use precise ranged shots and position around your target’s movement.', 'Watch Aimed Shot and Multi-Shot together. They share a cooldown, so choose the shot for the pull.'],
    ['Survival', 'damage', 'flexible', 'Combine ranged shots and traps, with melee attacks available to builds that weave them in.', 'Practice laying a trap in combat, then stepping back to the range you want for the next shot.'],
  ],
  Mage: [
    ['Arcane', 'damage', 'ranged', 'Build around Arcane spells and mana decisions over longer fights.', 'Watch your mana after a pull and compare how much recovery time different cast sequences need.'],
    ['Fire', 'damage', 'ranged', 'Use fire spells and critical strikes, with room to mix Frostfire Bolt into a hybrid build.', 'Try Frostfire Bolt after learning it and compare the time you need to create space for it.'],
    mage[2],
  ],
  Paladin: [
    tbcSpecs.Paladin[0],
    ['Protection', 'tank', 'melee', 'Use a shield to hold enemies and pick up a target through your Judgement taunt.', 'Practice using Consecration without breaking crowd control. Keep Righteous Fury active while tanking.'],
    classicRetribution,
  ],
  Rogue: [
    ['Assassination', 'damage', 'melee', 'Use dagger attacks and poisons to set up finishers.', 'Check your weapon poisons before a pull and leave energy for a dangerous cast you have to Kick.'],
    combatRogue,
    ['Subtlety', 'damage', 'melee', 'Use stealth, control and bleeds to build pressure on a target.', 'Pick a stealth opener, then keep Rupture active when the target will live through it.'],
  ],
  Shaman: [
    tbcSpecs.Shaman[0],
    ['Enhancement', 'damage', 'melee', 'Fight with weapon imbues, Stormstrike and situational totems.', 'Use Totemic Recall when the group leaves your totems behind.'],
    ['Enhancement (dungeon tank)', 'tank', 'melee', 'A situational build for coordinated five-player groups, using Rockbiter Weapon and a shield.', 'Agree on the role first and start with small pulls. Check how you will handle a loose target before attempting larger packs.'],
    shaman[2],
  ],
};

const mopSpecs = {
  Druid: [
    ['Balance', 'damage', 'ranged', 'Move between Lunar and Solar Eclipse and strengthen your damage-over-time spells.', 'Track your Eclipse bar while you refresh Moonfire and Sunfire.'],
    druid[1],
    ['Guardian', 'tank', 'melee', 'Use Bear Form and spend rage on Savage Defense or Frenzied Regeneration.', 'Use Savage Defense for avoidable physical swings. Keep enough rage for recovery when you are hurt.'],
    druid[3],
  ],
  Hunter: [
    hunter[0],
    hunter[1],
    ['Survival', 'damage', 'ranged', 'Use Explosive Shot, Black Arrow and other ranged attacks.', 'Watch for Lock and Load and practice reacting to it while keeping distance from the target.'],
  ],
  Mage: [
    ['Arcane', 'damage', 'ranged', 'Build Arcane Charges and manage your mana through longer casts.', 'Watch your charges and mana together before you reset charges with Arcane Barrage.'],
    mage[1],
    mage[2],
  ],
  Paladin: [
    paladin[0],
    paladin[1],
    ['Retribution', 'damage', 'melee', 'Build Holy Power and spend it on Templar’s Verdict or Divine Storm.', 'Practice switching spenders as a boss spawns a group of adds.'],
  ],
  Priest: [
    priest[0],
    ['Holy', 'healer', 'ranged', 'Use different Chakra states for single-target or group healing.', 'Choose a Chakra to match the next damage pattern before the group pulls.'],
    ['Shadow', 'damage', 'ranged', 'Keep shadow effects active and spend Shadow Orbs on Devouring Plague.', 'Watch when your Shadow Orbs and long-running effects need attention at the same time.'],
  ],
  Rogue: [rogue[0], combatRogue, rogue[2]],
  Shaman: [shaman[0], ['Enhancement', 'damage', 'melee', 'Mix melee attacks and Maelstrom Weapon casts, with totems for group utility.', 'Bind a Maelstrom Weapon cast and an interrupt where you can use either while moving.'], shaman[2]],
  Warlock: [
    warlock[0],
    ['Demonology', 'damage', 'ranged', 'Build Demonic Fury and transform with Metamorphosis to spend it.', 'Check how much Demonic Fury you can build before you need a burst window.'],
    warlock[2],
  ],
  Warrior: [warrior[0], ['Fury', 'damage', 'melee', 'Dual-wield and use Berserker Rage or critical strikes to work around Enrage.', 'Watch for Enrage before you spend the attacks you want to land in that window.'], warrior[2]],
};

function withClassicSpecs(classes, overrides) {
  return Object.fromEntries(Object.entries(classes).map(([name, [color, specs]]) => {
    return [name, [color, overrides[name] ?? specs]];
  }));
}

export const guideClassProfiles = {
  retail: retailClasses,
  forever: withClassicSpecs(coreClasses, foreverSpecs),
  'tbc-classic': withClassicSpecs(coreClasses, tbcSpecs),
  'mop-classic': withClassicSpecs({ ...coreClasses, ...laterClasses }, mopSpecs),
};
