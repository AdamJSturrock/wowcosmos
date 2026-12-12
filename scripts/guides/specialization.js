export const specializationGuide = {
  slug: 'beast-mastery-hunter',
  title: 'Beast Mastery Hunter guide for WoW Midnight',
  summary: 'Play a Beast Mastery Hunter in Midnight patch 12.1.7. Learn your boss opener, place your pet for cleave, and pick builds and gear for raids or Mythic+.',
  reviewed: '2026-12-12',
  checklist: [
    'Save a single-target talent loadout and a separate cleave loadout.',
    'Bind pet attack and recall alongside Counter Shot and a personal defensive.',
    'Practice two Bestial Wrath windows on a training dummy.',
    'Ask who is providing Bloodlust before a dungeon and bring a Ferocity pet if it is your job.',
    'Compare weapon, trinket, and tier-set changes with your current gear before spending upgrade currency.',
  ],
  sections: [
    {
      heading: 'What Beast Mastery brings to a group',
      paragraphs: [
        'Beast Mastery is ranged damage with a pet that does much of the work. You can keep shooting as you move, but your pet still has to reach the right enemy. On a boss that moves frequently, the gap between your position and your pet’s position matters as much as your own casting range.',
        'Before your next pull, put Kill Command, Barbed Shot, and Cobra Shot within easy reach. Make a separate bind for Wild Thrash, your pack attack. Put pet attack and pet follow somewhere you can hit them without looking. The movement keys you use to dodge a mechanic should never force you to let go of your interrupt key.',
      ],
    },
    {
      heading: 'Single-target priority',
      steps: [
        'Stay on the target your pet can reach. Use Bestial Wrath frequently and avoid sitting on it through a stretch where the boss is attackable. A short hold makes sense if the boss is about to disappear or if a required priority target is about to spawn.',
        'Spend Barbed Shot before its second charge finishes. Before Bestial Wrath, use charges you are about to waste so the burst window starts with room for new charges.',
        'Use Kill Command after Barbed Shot or Cobra Shot so Nature’s Ally can strengthen it. If both Kill Command charges are available, put a shot between them. Dark Ranger can also use Black Arrow to set up the next Kill Command.',
        'Use Cobra Shot when your higher-priority shots are unavailable. Keep enough Focus for the next Kill Command. With the Season 2 four-piece bonus, pay attention to Cobra Fang so you can spend it before your next Stomp would waste a stack.',
      ],
    },
    {
      heading: 'A repeatable boss opener',
      paragraphs: [
        'On a stationary boss with Pack Leader, start with your pet summoned and in range. Once the pull begins, spend your two opening Barbed Shot charges, use Bestial Wrath, and send Kill Command. Follow with Cobra Shot if no higher-priority action is ready, then continue weaving shots between Kill Commands. This is an opening sequence you can take to a dummy before adding consumables or encounter-specific timing.',
        'On a raid pull where adds arrive early, read the timer before you commit. If your group needs damage on those adds, send your pet to the priority enemy and adjust when you press Bestial Wrath so its damage reaches a target that matters. If the adds can die to passive cleave, stay on the boss and keep your original plan.',
      ],
    },
    {
      heading: 'Cleave around the pet',
      paragraphs: [
        'Wild Thrash applies Beast Cleave when you have the relevant talent. Open a grouped pull with Wild Thrash once the tank has established threat. Use the next Wild Thrash in your Bestial Wrath window where possible. When sending your pet into a stack, choose a target near the center so its cleave catches the pack. The target at your edge may leave nearby enemies outside the pet’s damage area.',
        'In a pull with one dangerous caster and several melee mobs, let the tank bring them together first. Interrupt the dangerous cast, then send your pet to the caster if it is inside the pack. If the caster stays off to the side, you can keep your pet on the central pack and swap or use a focus interrupt for the cast. In either case, follow the group’s plan for which enemy actually needs to die first.',
      ],
    },
    {
      heading: 'Build for the fight',
      bullets: [
        'Pack Leader leans into Kill Command and summoned beasts. Try it when you want to learn the core shot-and-pet rhythm before practicing a proc-heavy loadout.',
        'Dark Ranger adds Black Arrow into the priority. Practice spending it during Withering Fire and avoid letting Kill Command sit at full charges while managing procs. In packs, the damage of Black Arrow and its effects depends on which targets it can reach.',
        'For a raid boss, choose a build for the boss’s priority target profile. For Mythic+, take Wild Thrash and Beast Cleave and consider the utility your group needs. Save the two configurations separately so the next dungeon does not inherit your single-target raid setup.',
      ],
    },
    {
      heading: 'Set up for your next encounter',
      table: {
        caption: 'Beast Mastery loadouts and first decisions',
        columns: ['Encounter', 'Before the pull', 'When the fight changes'],
        rows: [
          ['Training dummy or single boss', 'Use your single-target loadout and send the pet onto an attackable enemy.', 'Hold Bestial Wrath briefly if a required add spawns soon.'],
          ['Spread adds', 'Identify which add must die first and check whether the pet can reach it.', 'Move the pet to the priority target. Let passive cleave handle nearby low-priority adds.'],
          ['Mythic+ trash pack', 'Load Wild Thrash and Beast Cleave. Confirm your assigned interrupt.', 'Move the pet toward the centre and save your interrupt for its assigned cast.'],
        ],
      },
      links: [
        ['Midnight Mythic+ dungeon entrances and casts', '/guides/retail/mythic-plus/'],
        ['Midnight raid entrances and assignments', '/guides/retail/raids/'],
      ],
    },
    {
      heading: 'Bring the right pet and utility',
      bullets: [
        'Use Counter Shot on the cast assigned to you. Save it through low-impact filler casts if a dangerous spell is about to start.',
        'Use Tranquilizing Shot on a removable enemy Enrage or Magic buff. Freezing Trap can control an isolated target when it is safe from the group’s damage.',
        'Bring a Ferocity pet if the group needs Primal Rage for its Bloodlust effect. If somebody else is covering that, a Tenacity pet is a defensive option.',
        'Use Survival of the Fittest ahead of a dangerous hit and Exhilaration when you need to recover health. Aspect of the Turtle can get you through some emergencies. Check each fight’s mechanic before relying on it.',
      ],
    },
    {
      heading: 'Choose your next gear upgrade',
      paragraphs: [
        'Start with your ranged weapon and tier-set progress. The Midnight Season 2 two-piece adds an extra Stomp to Barbed Shot, and the four-piece builds Cobra Fang for a stronger Cobra Shot. Check whether a proposed armor swap would complete or break a bonus before comparing it on item level alone.',
        'Compare trinkets and similarly ranked gear as part of your complete setup. If you simulate a swap, run a boss-length single-target test for raids and a separate multi-target scenario for dungeon pulls. Keep the talents and fight settings fixed for both sets of gear. A trinket that wins on a stationary boss can lose on a short pack where it never gets a second use.',
        'If you use an on-use trinket, try lining it up with Bestial Wrath when the timings fit naturally. If holding the trinket would cost a use before the fight ends, compare using it sooner. Test that decision on the particular fight you are preparing for.',
      ],
    },
    {
      heading: 'Review one pull at a time',
      links: [['Compare Midnight gearing tracks and upgrade costs', '/guides/retail/gearing/']],
      steps: [
        'Spend two minutes on a single dummy. Watch for Barbed Shot or Kill Command charges sitting full, and check that you can land a shot between Kill Commands.',
        'Repeat on a cluster of dummies. Send your pet toward the middle of the group, refresh Beast Cleave, and practice the first Wild Thrash inside Bestial Wrath.',
        'After a dungeon, review one pull where you trailed the group’s damage or missed a cast. Check pet position, cooldown timing, and your assigned interrupt before changing gear or talents.',
      ],
    },
  ],
  related: ['classes', 'mythic-plus', 'raids', 'gearing'],
};
