const updated = '2026-12-12';

function panorama(zone, caption) {
  return { src: `/src/lore-${zone}.webp`, caption, credit: 'Blizzard Entertainment' };
}

const silvermoon = ['Silvermoon City map', '/midnight/quelthalas/eversong-woods/silvermoon-city/'];
const eversong = ['Eversong Woods map', '/midnight/quelthalas/eversong-woods/'];
const harandar = ['Harandar map', '/midnight/quelthalas/harandar/'];
const zulaman = ['Zul’Aman map', '/midnight/quelthalas/zulaman/'];
const coast = ['Coiled Isle map', '/midnight/quelthalas/the-coiled-isle/'];
const voidstorm = ['Voidstorm and the planet Predacea', '/midnight/predacea/'];

function instance(name, slug) {
  return [`${name} instance map`, `/atlas/retail/${slug}/`];
}

function guide(title, slug) {
  return [title, `/guides/retail/${slug}/`];
}

export const retailGuides = [
  {
    slug: 'midnight',
    title: 'WoW Midnight campaign and expansion guide',
    summary: 'Start the level 80 campaign, unlock Haranir, catch up on Echoes of the Worldcore, and find the right activity at level 90.',
    updated,
    art: panorama('silvermoon', 'Silvermoon City, the shared campaign and endgame hub in Midnight'),
    quickStart: [
      'At level 80, take Midnight from the Image of Lady Liadrin and start the defense of the Sunwell.',
      'After Eversong, complete Zul’Aman, Harandar, and Arator’s Journey. Then follow the campaign into Voidstorm.',
      'At 90, finish the campaign achievement and choose an endgame path. Returning players can look up their next chapter under Journeys.',
    ],
    sections: [
      {
        heading: 'From the Sunwell to Silvermoon',
        paragraphs: [
          'The level-80 quest Midnight begins with the Image of Lady Liadrin summoning you to the Isle of Quel’Danas. Follow the introduction through The Light’s Summons and into Eversong Woods. The opening takes place on the Isle, so a flight to the old Burning Crusade version of Silvermoon will put you in the wrong place.',
          'Use the rebuilt Silvermoon as your return point for the bank, trainers, the Great Vault, and portals. Both factions have access to shared services. If a route toward an objective takes your Alliance character into a Horde-restricted area, backtrack to a shared street and approach from the city center.',
        ],
        links: [['Isle of Quel’Danas map', '/midnight/quelthalas/isle-of-queldanas/'], silvermoon],
      },
      {
        heading: 'Campaign order and the Haranir unlock',
        table: {
          caption: 'Midnight’s leveling campaign route',
          columns: ['Stage', 'Where it leads', 'What to finish'],
          rows: [
            ['Eversong Woods', 'Silvermoon and the southern forests', 'Complete the opening Eversong chapters to open the three campaign branches.'],
            ['Three parallel stories', 'Zul’Aman, Harandar, and Arator’s Journey', 'You can pick the order. Finish all three to continue the main story.'],
            ['Voidstorm', 'Predacea and the conflict with the Devouring Host', 'Finish the leveling storyline and check for the Midnight campaign achievement.'],
          ],
        },
        paragraphs: [
          'To recruit the Haranir, make Harandar your first branch. After the Harandar campaign, look for The War Beyond the Roots from Elder Hagar in Silvermoon and report to Lor’themar. Check for Allied Race: Haranir before going back to character creation. You can pursue this before finishing Voidstorm.',
        ],
        links: [eversong, harandar, zulaman, voidstorm, guide('Detailed 80–90 leveling route', 'leveling')],
      },
      {
        heading: 'Catch up from an earlier patch',
        paragraphs: [
          'Open the Adventure Guide and check Journeys alongside the campaign section of your quest log. If you left after launch, work through the Coiled Isle storyline in The Curse of Ula’tek before continuing The Promise of Tomorrow. That chapter returns you to Quel’Thalas and Zul’Aman before the confrontation with Kith’ix.',
          'Echoes of the Worldcore continues with The Return to Dornogal. Follow Arator and the expedition back to the Coreway. Talebound is a separate mode where you build a character inside the Storyteller’s tales and earn cosmetics with Bound Silver. The Omnium Folio is a separate progression system on the Isle of Quel’Danas. If the Runic Archive Orb leads nowhere, complete the Folio introduction or check for the Magister’s Missive skip on the Silvermoon balcony facing the Isle.',
        ],
        links: [coast, ['Dornogal map', '/the-war-within/khaz-algar/isle-of-dorn/dornogal/'], ['Midnight story audio tour', '/tours/expansion-midnight/']],
      },
      {
        heading: 'Your first evening at level 90',
        table: {
          caption: 'Pick one activity for your first session',
          columns: ['You want…', 'Start with…', 'A good first goal'],
          rows: [
            ['Solo or small-group progression', 'A Delve with Valeera', 'Clear a tier comfortably, then check the World row of the Vault.'],
            ['Outdoor combat', 'Normal Prey in Murder Row', 'Finish one hunt and learn what an ambush looks like.'],
            ['Five-player progression', 'An untimed dungeon', 'Learn the entrance and two dangerous casts before joining a low key.'],
            ['Boss encounters and set pieces', 'Raid Finder or a Normal learning group', 'Clear a wing and compare eligible loot in the Adventure Guide.'],
            ['A collection project', 'Player Housing', 'Buy a plot and earn or craft something for your first room.'],
          ],
        },
        links: [guide('Delves and Valeera', 'delves'), guide('Start a Prey hunt', 'prey'), guide('Dungeon unlocks and entrances', 'dungeons'), guide('Season 2 raid progression', 'raids'), guide('Buy and decorate a house', 'housing'), guide('Gearing and the Great Vault', 'gearing')],
      },
    ],
    related: ['leveling', 'gearing', 'housing'],
  },
  {
    slug: 'classes',
    title: 'Choosing a class in WoW Midnight',
    summary: 'Compare classes by role, combat range, and group utility. Test a specialization before you level, gear, or commit to it.',
    updated,
    art: { src: '/src/audio-tours/art/lady-liadrin.webp', caption: 'Lady Liadrin of the Blood Knights', credit: 'Blizzard Entertainment' },
    quickStart: [
      'Choose the role you want for most sessions: tank, healer, or damage.',
      'Shortlist two specializations in the chooser and compare movement, defensive buttons, and group utility.',
      'Practice a priority sequence on a dummy, then test both specs in the activity you expect to play.',
    ],
    sections: [
      {
        heading: 'Pick a role and a class you want to practice',
        table: {
          caption: 'Class shortlists by what you want to learn',
          columns: ['Goal', 'Try', 'What you are signing up for'],
          rows: [
            ['Tank with a clear active mitigation button', 'Protection Warrior or Guardian Druid', 'Keep Shield Block or Ironfur ready for physical pressure. Learn routes and position enemies away from your group.'],
            ['Keep players alive through predictable damage', 'Holy Priest or Restoration Shaman', 'Learn how to recover a player who falls behind, then plan a cooldown for an incoming group hit.'],
            ['Deal ranged damage while moving', 'Beast Mastery Hunter', 'Your pet can hold targets outdoors. In groups you still manage the pet and interrupt dangerous casts.'],
            ['Switch between different roles on one character', 'Paladin, Druid, or Monk', 'All three cover tanking, healing, and damage. Druid offers both melee and ranged damage specs.'],
            ['Play a Demon Hunter from mid-range', 'Devourer', 'Practice building resources while moving, then protect the window in which you spend them. Havoc is melee and Vengeance is a tank.'],
          ],
        },
      },
      {
        heading: 'Translate a talent tree into a rotation',
        steps: [
          'Identify your resource builder, spender, major cooldown, and the condition that makes any one of them more important. Try to explain the priority in one sentence.',
          'Read the Hero Talent tree and the Apex Talents at the bottom of the specialization tree. Make a loadout for a single target, then duplicate it and adapt the copy for groups of enemies.',
          'Set up the Cooldown Manager or your preferred action-bar layout so your resource and the buffs that drive your decisions are visible. Bind your interrupt, movement and personal defensive within easy reach.',
          'Use a training dummy to practice a normal opener and a restart after moving away. Then use several targets to see when an area spender overtakes a single-target one.',
        ],
      },
      {
        heading: 'Choose utility your group can actually use',
        paragraphs: [
          'For dungeons, check who brings a battle resurrection and who brings Bloodlust, Heroism, or an equivalent. Hunters, Mages, Shamans, and Evokers can fill the haste role with the appropriate ability or pet. Then check the encounter for the specific dispel you need. Removing magic from an ally and removing a buff from an enemy are separate jobs.',
          'Check the spec’s interrupt range and cooldown before volunteering for the first cast. For a recurring cast, name a second player and rotate. Save a stun or displacement for a pack that can be controlled, since some enemies are immune to those effects.',
        ],
        links: [guide('Practice roles in untimed dungeons', 'dungeons'), guide('Plan interrupts for Mythic+', 'mythic-plus')],
      },
      {
        heading: 'Test a spec in the activity you care about',
        table: {
          caption: 'Three short trial runs',
          columns: ['Activity', 'Practice task', 'What to review afterward'],
          rows: [
            ['Solo Delve', 'Handle one pack with your defensive and one with Valeera’s support.', 'Could you move and keep dealing damage or healing?'],
            ['Follower or Normal dungeon', 'Track one dangerous cast and keep an emergency button for one boss ability.', 'Did you see the cast and act before it finished?'],
            ['Raid Finder or a Normal learning group', 'Stay alive through one movement mechanic without losing track of your main cooldown.', 'Would a different keybind, talent, or positioning choice help?'],
          ],
        },
        links: [guide('Starter Delve route', 'delves'), guide('Prepare for a first raid', 'raids')],
      },
    ],
    related: ['leveling', 'dungeons', 'mythic-plus'],
  },
  {
    slug: 'delves',
    title: 'WoW Midnight Delves, Valeera and Kindo’jan guide',
    summary: 'Choose a tier, spend Restored Coffer Keys where they matter, and unlock the Labyrinth of Kindo’jan for your Warband.',
    updated,
    art: panorama('eversong', 'Eversong Woods, home of the Shadow Enclave and the entrance to Kindo’jan'),
    quickStart: [
      'Meet Valeera at the Delver’s Headquarters in central Silvermoon.',
      'Clear the highest tier you can handle safely to unlock the next tier across your Warband.',
      'For gear, save keys for Bountiful runs and work toward Tier 8. Tier 11 offers additional rewards for deeper progression.',
    ],
    sections: [
      {
        heading: 'Find your first Delve and set up Valeera',
        paragraphs: [
          'Start at the Delver’s Headquarters in central Silvermoon, where you can pick up the introduction and check the seasonal Journey. The Shadow Enclave in Eversong and Twilight Crypts in Zul’Aman are good first destinations. Hover the map marker to see which story is running and whether the Delve is Bountiful. Story variants can change the objectives, hazards and direction you travel through the same cave.',
        ],
        table: {
          caption: 'Choose Valeera’s role for the problem you are having',
          columns: ['What goes wrong', 'Try', 'How to play it'],
          rows: [
            ['Damage wears you down between pulls', 'Healer', 'Pick up healing drops as needed. Leave yourself room to dodge and still reach them.'],
            ['You cannot finish casts or survive melee', 'Tank', 'Let her engage first. Stand away from the direction enemies face and reserve your own defensive for threats that target you.'],
            ['You survive with time and health to spare', 'Damage', 'Use your own recovery and defensive abilities. Check whether your Combat and Utility Curios still support your role.'],
          ],
        },
        links: [silvermoon, eversong, zulaman],
      },
      {
        heading: 'Clear tiers without burning your keys',
        steps: [
          'Use ordinary runs to learn the route. Clear a tier to unlock the next one across your Warband. Check the difficulty selector before entering, especially when joining an alt or a party.',
          'At the checkpoint, compare remaining revives with the pulls left. Use corners to bring casters together and leave yourself a path around hazardous ground.',
          'Get Restored Coffer Keys through eligible weekly outdoor rewards and other sources listed in the Delver’s Guide. Keys are character-specific. Take one to an active Bountiful Delve and keep revives in reserve for the treasure room.',
          'Open the Bountiful Coffer at the end. If you loot Delver’s Bounty, use it before the final boss on a strong run to reveal a separate Hidden Trove. Aim for Tier 8 or above before using a Bounty if your character can clear it.',
        ],
      },
      {
        heading: 'Season 2 rewards and the Delver’s Journey',
        table: {
          caption: 'Midnight Season 2 reward milestones',
          columns: ['Goal', 'Target', 'What you gain'],
          rows: [
            ['Learn the route', 'An ordinary run below your limit', 'Tier unlocks and progress toward the World row where eligible.'],
            ['Find gear efficiently', 'Tier 8 Bountiful', 'Standard Bountiful gear reaches Champion. A qualifying World Vault reward or Hidden Trove reaches Hero.'],
            ['Collect higher-tier rewards', 'Tier 11 Bountiful', 'Check your Journey rank for Gilded Stash and other bonus rewards. Ascendant Venomstones become available after Orin’s unlock.'],
            ['Practice the Nemesis', 'Venomfall Deeps', 'Fight Azta’rec in the dedicated Nemesis Delve. This is a different challenge from clearing a normal tier.'],
          ],
        },
        paragraphs: [
          'Bountiful clears and Coffers help advance the Delver’s Journey. Check the next unlock at headquarters before committing a batch of keys. Season 2 includes upgrades to the key supply and a chance at Hero gear from Tier 11 Bountiful Coffers after the relevant Journey perk.',
        ],
        links: [guide('Great Vault and Venomstone upgrades', 'gearing'), guide('Nightmare Prey and outdoor rewards', 'prey')],
      },
      {
        heading: 'Unlock the nine-chamber Labyrinth of Kindo’jan',
        steps: [
          'Accept The Long Way Around during the campaign and meet Liadrin above Thresh Cove. You can also take The Labyrinth from Kul’amara the Fierce at Tokka’s Landing on the Coiled Isle.',
          'Head north of Amani Pass in Eversong Woods. Meet Valeera at the entrance and accept Dangers Untold and Hardships Unnumbered.',
          'Complete the Chamber of Rites and speak to Kinduru. This opens the remaining chambers for your Warband.',
          'Use the branch objectives to plan what you want to clear. Take a lower tier to learn chamber mechanics and leave the Tier 11 solo challenge for a character that can handle extended fights.',
        ],
        links: [coast, eversong],
      },
    ],
    related: ['gearing', 'prey', 'dungeons'],
  },
  {
    slug: 'leveling',
    title: 'WoW Midnight leveling from 80 to 90',
    summary: 'Follow the fastest route that preserves your first character’s campaign unlocks, then level alts through skips, quests and dungeons.',
    updated,
    art: panorama('harandar', 'Harandar, one of the three campaign branches available after Eversong'),
    quickStart: [
      'Complete the opening in Eversong and set your Hearthstone in Silvermoon.',
      'Finish each campaign branch before heading for Voidstorm. Add nearby side quests when your next chapter is level-gated.',
      'After level 90, finish the Midnight achievement and check for the campaign skip on future characters.',
    ],
    sections: [
      {
        heading: 'First character route from the Sunwell to Voidstorm',
        table: {
          caption: 'First character leveling priorities',
          columns: ['Stage', 'Do this', 'Use extra time for'],
          rows: [
            ['Level 80 and the intro', 'Take Midnight from the Image of Lady Liadrin and complete the defense of the Sunwell.', 'Open flight paths and bind your Hearthstone after arriving in Silvermoon.'],
            ['Eversong Woods', 'Follow the campaign shield and finish the zone’s lead-in to the three story branches.', 'Group side quests around each town and pick up nearby Delve or dungeon quests.'],
            ['Zul’Aman, Harandar and Arator’s Journey', 'Complete all three in any order. Pick Harandar first if you want to recruit the Haranir.', 'Stay with a single branch until it ends instead of burning travel time between branches.'],
            ['Voidstorm and level 90', 'Complete the last campaign strand and check the Midnight achievement.', 'If you reach 90 during the story, finish the remaining chapters before switching your focus to gear.'],
          ],
        },
        links: [silvermoon, eversong, zulaman, harandar, voidstorm],
      },
      {
        heading: 'Build a quest loop around each hub',
        steps: [
          'Arrive at a town, pick up the flight point, repair, empty your bags, and pick up the quests that share an area or type of enemy.',
          'Turn on tracking for those objectives and follow a loop that returns to the same hub. Take an efficient detour for a flight point or a quest that shares your route.',
          'Return with several quests ready to hand in. If you hit a level requirement for the next chapter, use side quests or an unlocked Normal dungeon instead of repeatedly traveling back and forth.',
          'Queue while you quest if you want group practice. Come back to your route when the run is over.',
        ],
      },
      {
        heading: 'Know when a dungeon is worth the detour',
        paragraphs: [
          'Windrunner Spire can unlock through Haunting Melodies or level 81, and Murder Row through One Fel Swoop or level 83. Other launch dungeons open through their associated quests or later level milestones. Open Dungeon Finder for the options actually available to that character.',
          'Take a dungeon quest to the entrance with you when you can. For exploration or story quests, choose a Follower version where offered. If the same dungeon is moving faster than you can learn the mechanics, finish your leveling route and practice that dungeon with more gear.',
        ],
        links: [guide('Full dungeon unlock and entrance list', 'dungeons'), instance('Windrunner Spire', 'windrunner-spire'), instance('Murder Row', 'murder-row')],
      },
      {
        heading: 'Level an alt after the campaign is complete',
        paragraphs: [
          'After the Warband earns the Midnight campaign achievement, take Midnight on the alt and look for the intro skip at the Image of Lady Liadrin. In Silvermoon, check the Adventure Guide and available quests for the separate campaign or Adventure Mode option. The available skip depends on which campaign milestone your Warband has reached.',
          'For a damage specialization with a long queue, quest in one zone and join the dungeon when it pops. If Timewalking is active and the character qualifies, compare one run with a quest loop before committing the session. At 90, use the bank and relevant unlock quests before spending gold replacing gear you will discard in a few runs.',
        ],
        links: [guide('First gearing session at level 90', 'gearing'), guide('Pick and practice a leveling spec', 'classes')],
      },
    ],
    related: ['midnight', 'dungeons', 'gearing'],
  },
  {
    slug: 'dungeons',
    title: 'WoW Midnight dungeon unlocks, entrances and difficulty',
    summary: 'Find all nine Midnight dungeons, see the quest or level that opens each one, and pick a difficulty to learn your route.',
    updated,
    art: panorama('voidstorm', 'The Voidstorm, where Nexus-Point Xenas and Voidscar Arena are located'),
    quickStart: [
      'Open Dungeon Finder to see what your character can queue for. Several dungeons unlock earlier through their story quests.',
      'Use Follower mode where offered to finish a story quest. Use Normal or Heroic to practice playing with other people.',
      'For Mythic 0, set dungeon difficulty before entering with a premade group. Check the seasonal list first.',
    ],
    sections: [
      {
        heading: 'The unlock quest and level for each dungeon',
        paragraphs: [
          'For the original Midnight dungeons, complete the listed quest or reach the corresponding level on your Warband. The ninth dungeon, Altar of Fangs, was added with the Coiled Isle. Select the difficulty in Dungeon Finder or the Adventure Guide to check character-specific entry and loot.',
        ],
        table: {
          caption: 'Midnight dungeon unlocks',
          columns: ['Dungeon and zone', 'Associated quest', 'Level'],
          rows: [
            ['Windrunner Spire · Eversong Woods', 'Haunting Melodies', '81'],
            ['Murder Row · Silvermoon City', 'One Fel Swoop', '83'],
            ['Maisara Caverns · Zul’Aman', 'Maisara Hungers', '85'],
            ['The Blinding Vale · Harandar', 'Lightbloom Roots', '88'],
            ['Den of Nalorakk · Zul’Aman', 'Unforgiven', '88'],
            ['Magisters’ Terrace · Isle of Quel’Danas', 'Homecoming', '90'],
            ['Nexus-Point Xenas · Voidstorm', 'Eclipse', '90'],
            ['Voidscar Arena · Voidstorm', 'Breaking the Triad', '90'],
            ['Altar of Fangs · The Coiled Isle', 'The Vaults of Atal’Utek: Altar of Fangs', '90'],
          ],
        },
        links: [
          instance('Windrunner Spire', 'windrunner-spire'), instance('Murder Row', 'murder-row'), instance('Maisara Caverns', 'maisara-caverns'),
          instance('The Blinding Vale', 'the-blinding-vale'), instance('Den of Nalorakk', 'den-of-nalorakk'), instance('Magisters’ Terrace', 'magisters-terrace-dungeon'),
          instance('Nexus-Point Xenas', 'nexus-point-xenas'), instance('Voidscar Arena', 'voidscar-arena'), instance('Altar of Fangs', 'altar-of-fangs'),
        ],
      },
      {
        heading: 'Which difficulty should you queue or walk into?',
        table: {
          caption: 'How to enter and what to practice',
          columns: ['Difficulty', 'How to enter', 'Why play it'],
          rows: [
            ['Follower', 'Select Follower Dungeons in Dungeon Finder when available.', 'Run with NPCs, pause outside combat, and learn the layout at your pace.'],
            ['Normal', 'Queue in Dungeon Finder after meeting the unlock.', 'Level, finish story objectives and practice using your group tools.'],
            ['Heroic', 'Check the max-level and gear requirements under Dungeon Finder.', 'Start earning Dungeon Vault credit and practice the seasonal pool.'],
            ['Mythic 0', 'Make a premade group, set difficulty to Mythic, and go to the door.', 'Learn Mythic mechanics without a timer or enemy forces requirement.'],
            ['Mythic+', 'Enter on Mythic and use the correct Keystone at the Font of Power.', 'Complete an enemy forces route and kill all bosses while racing a timer.'],
          ],
        },
        links: [guide('From Mythic 0 to your first Keystone', 'mythic-plus'), guide('Gearing and the Dungeon Vault row', 'gearing')],
      },
      {
        heading: 'Practice two mechanics on your first run',
        steps: [
          'Check the Adventure Guide’s boss list before queuing. Pick one defensive cue from a boss and a dangerous cast from the first few packs.',
          'In Altar of Fangs, practice assigning multiple interrupts to Toxic Atrophy during the Writhing Coil encounter. Save movement for Death Rattle so you can stretch and break the tether.',
          'If you are healing, put your dispel on a reliable binding and read which debuffs are your responsibility. If you tank, move frontal attacks away from the group before choosing whether to combine packs.',
          'Before the last boss, check how much damage the group can take while moving. Save a defensive for a predictable spike and explain the cue to anyone who has not seen it.',
        ],
        links: [instance('Altar of Fangs', 'altar-of-fangs'), guide('Class utility and role practice', 'classes')],
      },
      {
        heading: 'When the queue or loot list looks wrong',
        paragraphs: [
          'A dungeon you can run on Normal may sit outside the active Heroic, Mythic 0 or Keystone pool. Check the difficulty selector and the season’s dungeon list. For older instances with a reused name, use the entrance tied to the current expansion or the Timeways route in Silvermoon. Magisters’ Terrace has an older Burning Crusade instance with the same name.',
          'If the item you want still looks absent, select the correct specialization in the Loot tab of your Adventure Guide. A dungeon might be available while a specific difficulty or loot track is not.',
        ],
        links: [silvermoon, ['Browse loot in the item atlas', '/items/']],
      },
    ],
    related: ['mythic-plus', 'leveling', 'gearing'],
  },
  {
    slug: 'mythic-plus',
    title: 'WoW Midnight Season 2 Mythic+ and Keystone guide',
    summary: 'Get your first key, find all eight Season 2 entrances, handle affix and route changes, and see what each key level earns.',
    updated,
    art: panorama('zulaman', 'Zul’Aman, home of the Den of Nalorakk dungeon'),
    quickStart: [
      'Complete a Mythic 0 or check with Lindormi by the Timeways portal for a Keystone.',
      'Start at +2, confirm the dungeon before you travel, and agree whether the group will finish after the timer.',
      'Plan forces before the last transition and assign a second interrupt for repeat casts.',
    ],
    sections: [
      {
        heading: 'Get a key and start a first run',
        steps: [
          'Finish a Mythic dungeon or check whether Lindormi has a key for you by the Timeways portal in Silvermoon. You can join someone else’s listing before you own a key.',
          'Open Premade Groups, choose Dungeons, and find a +2 listing or create one. Fill one tank, one healer and three damage slots. Set expectations about learning, timing and finishing.',
          'Travel to the correct entrance, set Mythic, and zone in. After food, talents, repairs and affix planning, the key holder uses the Font of Power near the start.',
          'If the group misses the timer and everyone stays, finish the bosses and forces for completion credit. For future runs, ask Lindormi about lowering a key that has outgrown your group.',
        ],
        links: [silvermoon, guide('Untimed dungeon practice', 'dungeons')],
      },
      {
        heading: 'All eight Season 2 dungeon entrances',
        table: {
          caption: 'Live Season 2 dungeon pool',
          columns: ['Dungeon', 'Travel from Silvermoon'],
          rows: [
            ['Altar of Fangs', 'Take the Coiled Isle route and head to the Vaults of Atal’Utek.'],
            ['Den of Nalorakk', 'Fly into Zul’Aman and follow the dungeon marker to the den.'],
            ['Murder Row', 'Stay inside Silvermoon. The entrance is near Astalor’s Sanctum.'],
            ['The Blinding Vale', 'Travel into southwestern Harandar and follow the instance marker.'],
            ['Voidscar Arena', 'Head to the Voidstorm and follow the current entrance marker.'],
            ['Kings’ Rest', 'Take the Zuldazar portal in the Timeways.'],
            ['Temple of Sethraliss', 'Take the Vol’dun portal in the Timeways.'],
            ['Ruby Life Pools', 'Take the Waking Shores portal in the Timeways.'],
          ],
        },
        links: [
          instance('Altar of Fangs', 'altar-of-fangs'), instance('Den of Nalorakk', 'den-of-nalorakk'), instance('Murder Row', 'murder-row'), instance('The Blinding Vale', 'the-blinding-vale'),
          instance('Voidscar Arena', 'voidscar-arena'), instance('Kings’ Rest', 'kings-rest'), instance('Temple of Sethraliss', 'temple-of-sethraliss'), instance('Ruby Life Pools', 'ruby-life-pools'),
        ],
      },
      {
        heading: 'Plan enemy count, affixes and interrupts',
        paragraphs: [
          'At +2–4, look for enemies highlighted by Lindormi’s Guidance and use them to learn a route. From +5, read the active Bargain on the Keystone. Decide who controls Ascendant orbs, interrupts the Voidbound Emissary, collects Pulsars, or clears Devour effects, as applicable. Fortified and Tyrannical start rotating at +7, and both are active from +10. Guile replaces the Bargain at +12, where each mistake is more expensive.',
        ],
        steps: [
          'Check enemy forces before a drop, transport, or door you cannot easily reverse. Pick a nearby correction pack if you are short. Extra enemies after 100% only cost time.',
          'Give repeat casts an interrupt order. In Altar of Fangs, cover the Writhing Coil’s consecutive Toxic Atrophy casts and call the kick for Mass Envenom in the final stretch.',
          'Use a personal defensive for predictable damage and keep risky add packs small if interrupts, stuns or the healer’s cooldowns are unavailable. If there’s a wipe, call the missed mechanic during the run back.',
        ],
      },
      {
        heading: 'Loot, Vault credit and season goals',
        table: {
          caption: 'Season 2 reward milestones',
          columns: ['Difficulty', 'End-of-run item level', 'Dungeon Vault item level'],
          rows: [
            ['Mythic 0', '292', '302'],
            ['+2 to +3', '295', '305'],
            ['+4', '298', '308'],
            ['+5', '302', '308'],
            ['+6', '305', '311'],
            ['+7', '305', '315'],
            ['+8 to +9', '308', '315'],
            ['+10 or higher', '311', '318'],
          ],
        },
        paragraphs: [
          'Open the Dungeon row after a run. Its choices unlock at 1, 4 and 8 qualifying clears. Your fourth-best and eighth-best difficulties determine the corresponding choices, so one high clear cannot raise all three slots. To earn a dungeon teleport, time +10 or higher for that dungeon. Track your seasonal rating separately under Mythic+.',
        ],
        links: [guide('Choose a Great Vault item and spend crests', 'gearing')],
      },
    ],
    related: ['dungeons', 'gearing', 'classes'],
  },
  {
    slug: 'professions',
    title: 'WoW Midnight professions, Knowledge and crafting orders',
    summary: 'Pick a profession and specialization, learn what quality ranks mean, and order or recraft gear without wasting a Spark.',
    updated,
    art: panorama('silvermoon', 'Silvermoon City, where Midnight’s profession trainers and crafting stations are based'),
    quickStart: [
      'Train the Midnight version of your profession in Silvermoon and inspect the specialization tree.',
      'Decide which product you want to make before investing Knowledge or buying high-rank materials.',
      'For a specific piece of gear, agree on quality, reagents, commission and recrafting before placing a personal order.',
    ],
    sections: [
      {
        heading: 'Pick a profession that matches your routine',
        table: {
          caption: 'Choose what you want to make or gather',
          columns: ['Goal', 'Consider', 'First decision'],
          rows: [
            ['Earn gold while exploring', 'Mining, Herbalism, or Skinning', 'Pick routes you already travel and compare the value of raw materials with the time it takes to gather them.'],
            ['Make group consumables', 'Alchemy, Cooking, or Inscription', 'Choose a product you use often and read the recipe preview before buying a stack of materials.'],
            ['Make gear, weapons, gems or enchants', 'Blacksmithing, Leatherworking, Tailoring, Jewelcrafting, Enchanting, or Engineering', 'Check the exact item, slot, and required specialization first. Similar gear can take separate nodes.'],
            ['Decorate your home', 'Any profession with the recipe you want', 'Look in older expansion recipe lists as well as Midnight. Buy or order occasional crafts instead of learning a profession for one piece.'],
          ],
        },
        links: [silvermoon, guide('Player Housing and decor', 'housing')],
      },
      {
        heading: 'Spend Knowledge on a product and get the right stats',
        steps: [
          'At the trainer, open the Midnight recipe list. Pick an item or group of materials you expect to make regularly.',
          'Read the relevant Knowledge nodes before spending points. Follow the path that raises skill or output on that recipe. Check the preview again after changing tools or specialization.',
          'Get early Knowledge from First Crafts and eligible Patron Orders. Inspect the materials you need to supply and the reward before filling an order. Profession-specific Artisan’s Moxie can buy recipes and other profession goods.',
          'Choose profession equipment that helps the work you actually do. Skill helps reach a quality threshold. Multicraft can improve output where applicable, Resourcefulness can save materials, and Concentration can bridge a quality gap on an eligible craft.',
        ],
        paragraphs: [
          'Most Midnight stackable reagents and consumables with quality have two ranks, while crafted equipment can have five. Compare the final output shown by the recipe with the cost difference. Patch 12.1.7 also removes the crafting cooldown cost for relevant Patron Orders, so check those before using the ordinary recipe.',
        ],
      },
      {
        heading: 'Place the right kind of crafting order',
        table: {
          caption: 'Which order type should you use?',
          columns: ['Order', 'Who fills it', 'When it works'],
          rows: [
            ['Public', 'Any eligible crafter', 'Use it when the outcome quality is unimportant and you can supply all required materials.'],
            ['Guild', 'A crafter in your guild', 'Use it to work with a guildmate and set minimum quality where the form allows.'],
            ['Personal', 'The named character', 'Use it for an agreed quality, optional reagents and commission. Confirm whose materials are missing.'],
            ['Patron', 'An NPC posts it for a crafter to fill', 'Sort by the rewards and the materials you have to supply yourself.'],
          ],
        },
      },
      {
        heading: 'Order, upgrade or recraft a piece of gear',
        steps: [
          'Confirm armor type, slot, item level and whether the recipe needs a current-season Spark or an optional crest reagent. Check which stats and embellishments the item accepts.',
          'Agree with your crafter on the output quality, materials and commission. If Concentration is required, include that in the conversation.',
          'Send the order in Silvermoon and set the minimum quality where offered. If it cannot be filled, revisit the materials or requirement with the crafter before sending the order again.',
          'If you already own the crafted item, open Recrafting and inspect the materials and optional changes. Compare its maximum future level with your likely raid, dungeon or Vault replacement before spending.',
        ],
        links: [guide('Choose where to spend your Spark and crests', 'gearing'), ['Browse equipment in the item atlas', '/items/']],
      },
    ],
    related: ['gearing', 'housing', 'dungeons'],
  },
  {
    slug: 'raids',
    title: 'WoW Midnight raids, entrances and Season 2 progression',
    summary: 'Find the Season 1 and 2 entrances, choose a difficulty, and plan assignments for the Venomous Abyss and Kith’ix.',
    updated,
    art: { src: '/src/audio-tours/art/raid-voidspire-cosmos.webp', caption: 'The Voidspire rises over Voidstorm in Midnight Season 1', credit: 'Blizzard Entertainment' },
    quickStart: [
      'For Season 2, head to the Coiled Isle for the Venomous Abyss or the Unbinding of Kith’ix. Find the Tidebound Grotto in Eversong.',
      'Use Raid Finder or Story Mode where available before a Normal or Heroic progression group.',
      'Before pulling, assign tanks, soaks and dispels by name. Check the selected difficulty in the Adventure Guide.',
    ],
    sections: [
      {
        heading: 'Where to find each Midnight raid',
        table: {
          caption: 'Raid entrances by season',
          columns: ['Season', 'Instance and zone', 'What you’re joining'],
          rows: [
            ['2', 'The Venomous Abyss · Coiled Isle', 'An eight-boss raid headed by Ula’tek.'],
            ['2', 'The Unbinding of Kith’ix · Coiled Isle', 'A standalone single-boss encounter. The Mythic version supports 15–25 players.'],
            ['2', 'The Tidebound Grotto · Eversong Woods', 'A Lair with a World version and grouped difficulties.'],
            ['1', 'The Voidspire · Voidstorm', 'The larger launch raid.'],
            ['1', 'The Dreamrift · Harandar', 'A single-boss raid against Chimaerus.'],
            ['1', 'March on Quel’Danas · Eversong Woods', 'The launch season’s conclusion on the Isle of Quel’Danas.'],
          ],
        },
        links: [
          instance('The Venomous Abyss', 'the-venomous-abyss'), instance('The Unbinding of Kith’ix', 'the-unbinding-of-kithix'), instance('The Tidebound Grotto', 'the-tidebound-grotto'),
          instance('The Voidspire', 'the-voidspire'), instance('The Dreamrift', 'the-dreamrift'), instance('March on Quel’Danas', 'march-on-queldanas'),
        ],
      },
      {
        heading: 'Start at a difficulty that matches your goal',
        paragraphs: [
          'Choose Story Mode where offered if you want to see a finale without scheduling a full raid. Raid Finder lets you queue for available wings and get familiar with layouts. For a Normal group, ask which bosses are planned and be ready to take assignments. For Heroic, read the mechanic differences before logging in and expect a tighter response window.',
          'In the Adventure Guide, choose the exact raid, difficulty and boss. Use the role filter to read core abilities. Set your loot specialization and check the raid ID before accepting a lockout. A single-boss raid and a wing of a longer raid are separate instances.',
        ],
        links: [guide('Raid credit, upgrades and bonus rolls', 'gearing'), ['Browse raid drops in the item atlas', '/items/']],
      },
      {
        heading: 'Venomous Abyss progression assignments',
        table: {
          caption: 'What to prepare before the harder Heroic pulls',
          columns: ['Encounter', 'Assign before pulling', 'Check after a wipe'],
          rows: [
            ['Sszorak', 'Name both Mutilate soak teams and have the tanks call their Ravage swaps.', 'Confirm whose turn it was and whether a player soaked twice instead of splitting groups.'],
            ['The Coiled Altar', 'Set target calls for Zul’jan and Malacrass. Save burst for Zul’jan’s increased damage window.', 'Bring their health totals into balance so both die close together.'],
            ['Ula’tek', 'Discuss how to handle the Wretch and who watches its incoming venom buff.', 'Check where the Wretch was placed and how much time the raid lost to empowered adds.'],
          ],
        },
        links: [coast, ['The Venomous Abyss audio tour', '/tours/raid-the-venomous-abyss/']],
      },
      {
        heading: 'Kith’ix on Normal and Heroic',
        steps: [
          'In the opening phase, keep spawned adds away from Kith’ix. Have the off-tank collect the Hulk, focus Voidweavers, and stagger detonations from the fixating Beetles. Kill the eggs promptly on Heroic.',
          'Before Extinguish, take one Light’s Embrace orb per player. Have a defensive ready if you are cut off from an orb. Tanks use a defensive and swap after Dark Devastation.',
          'Clear adds before the intermission, fight inside Liadrin’s Refulgent Bulwark, and heal through Abyssal Grasp before the target is dragged out. Have assigned players intercept Eclipse Fragments on Heroic.',
          'At 25% health, use your planned Bloodlust timing, put Null Gates in the agreed positions, and finish before the eighth Eightfold Eclipse cast. If your team loops into another intermission, look for damage lost to uncontrolled adds before cutting healer cooldowns.',
        ],
        links: [instance('The Unbinding of Kith’ix', 'the-unbinding-of-kithix')],
      },
    ],
    related: ['gearing', 'classes', 'mythic-plus'],
  },
  {
    slug: 'gearing',
    title: 'WoW Midnight Season 2 gearing and Great Vault guide',
    summary: 'Gear up at level 90 with a solo or group route, choose your Great Vault reward, and plan Catalyst, crafting, and Venomstone upgrades.',
    updated,
    art: panorama('silvermoon', 'Silvermoon City houses the Great Vault and the Catalyst'),
    quickStart: [
      'At 90, set your loot specialization and identify your weakest weapon, trinket, and armor slots.',
      'Run two suitable World activities or one eligible dungeon to start your weekly Vault. Use direct drops to replace weaker pieces before reset.',
      'After reset, claim one item from the Silvermoon bank. Then decide whether to spend your Spark, crests, or Catalyst charges.',
    ],
    sections: [
      {
        heading: 'A first evening at level 90',
        paragraphs: [
          'Finish the campaign on your first character and check the map for available weekly events. If your gear is a season behind, the current campaign and the weekly Void Assault cache can replace weak pieces before an organized run. If you are returning in Echoes of the Worldcore, also inspect Maren Silverwing’s Field Accolade stock in Silvermoon. Buy only the slot you are trying to fill.',
        ],
        table: {
          caption: 'Pick a gearing route by the content you can finish regularly',
          columns: ['You play', 'Start with', 'When to move up'],
          rows: [
            ['Solo', 'Weekly outdoor cache, affordable pieces from the Field Accolade vendor, and Normal or Hard Prey.', 'When Tier 7 Delves are reliable, compare Tier 8 Bountiful rewards and Nightmare Prey for a stronger World Vault.'],
            ['Five-player', 'Heroic or Timewalking for eligible drops and Dungeon Vault credit. Run an untimed Mythic dungeon to practice.', 'Move into low Keystones when your group can handle the priority kicks and surviving bosses consistently.'],
            ['Raid', 'Queue for Raid Finder wings and fill holes with Delves, dungeons, or a crafted item. Set your loot specialization.', 'Join Normal or Heroic for a boss you have prepared. Save a bonus roll for an eligible boss with multiple useful drops.'],
          ],
        },
        links: [silvermoon, guide('Bountiful Delves and tier unlocks', 'delves'), guide('Dungeon difficulties and entrances', 'dungeons'), guide('Season 2 raid entrances', 'raids')],
      },
      {
        heading: 'Use the Great Vault thresholds to plan the week',
        paragraphs: [
          'Open the Great Vault inside the Silvermoon bank, near the bankers. You unlock choices by completing activities before the region’s weekly reset. You pick one reward total, even if all nine choices are unlocked. Open the Vault before your final session of the week to verify credit for the activity and difficulty you completed.',
          'For a second or third Dungeon choice, the difficulty of your fourth or eighth qualifying completion sets that choice. One high key and three easier runs can improve the first choice without raising the second to the highest key. If you aim for a Hero World choice, do enough Tier 8 or higher Delves or Nightmare hunts to fill the threshold at that difficulty.',
        ],
        table: {
          caption: 'Great Vault activity thresholds',
          columns: ['Row', 'Choices at', 'What counts'],
          rows: [
            ['Raid', '2, 4, 6', 'Eligible current-season raid boss defeats. Inspect the raid row for credited kills and difficulty.'],
            ['Dungeon', '1, 4, 8', 'Eligible Heroic, Timewalking, base Mythic, and Mythic Keystone completions.'],
            ['World', '2, 4, 8', 'Eligible Delves, Prey hunts, Ritual Sites, and outdoor activities.'],
          ],
        },
        links: [silvermoon, guide('Pick your first Keystone', 'mythic-plus'), guide('Which Prey difficulty to run', 'prey')],
      },
      {
        heading: 'Spend Mistcrests in the slots you will keep',
        table: {
          caption: 'Standard Season 2 upgrade bands',
          columns: ['Track', 'Standard item levels', 'Typical route'],
          rows: [
            ['Adventurer', '266–282', 'Normal Prey, early Delves, and Heroic seasonal dungeons.'],
            ['Veteran', '279–295', 'Weekly outdoor rewards, Hard Prey, Raid Finder, and some Delves.'],
            ['Champion', '292–308', 'Normal raid, early Keystones, Tier 7+ Bountiful Delves, and Nightmare Prey.'],
            ['Hero', '305–321', 'Heroic raid and higher Keystones. Tier 8+ Delves can open a Hero World Vault choice.'],
            ['Myth', '318–334', 'Mythic raid, Heroic raid Vault, and the Dungeon Vault from eligible +10 or higher runs.'],
          ],
        },
        paragraphs: [
          'The track on an item sets its upgrade ceiling. Some late-raid and special rewards can exceed the standard bands. Spend first on a weapon that increases your output or on a durable piece you already plan to wear. Delay spending on a filler shoulder, chest, or leg slot when a tier piece or higher-track reward is likely this week.',
          'If two pieces currently have the same item level, compare their upgrade ceilings, set bonus, and effect before replacing either. The Season 2 crest cap has been lifted. The upgrade vendor still shows the currency you need for the item you select.',
        ],
        links: [['Browse gear and loot sources', '/items/'], guide('Order or recraft a piece of equipment', 'professions')],
      },
      {
        heading: 'Choose tier, a crafted item, or a bonus roll',
        steps: [
          'Preview eligible seasonal pieces at the Catalyst in Silvermoon. Head, shoulders, chest, hands, and legs can contribute to your two- or four-piece set. Other converted slots can give matching appearances. During Season 2, eligible conversions keep the original secondaries and special effects.',
          'If two Vault items are close, compare completing a tier bonus now with the long-term value of a higher-track weapon or trinket. Apply your chosen Catalyst conversion after selecting the Vault reward so you can avoid spending a charge on the same slot.',
          'Use a Spark of Tides when there is a clear gap a crafted item can hold. Set the order’s quality and item level with the crafter and review the crest reagent and embellishment before confirming.',
          'Inspect the eligible loot pool before spending a Nebulous Voidcore. In Season 2, Heroic raid bonus rolls can award Myth-track items. Follow Decimus’s quest In the Catalyst’s Shadow in Voidstorm and Orin Straylight’s Prismatic Potential in Silvermoon for the midseason Voidcore path.',
        ],
        links: [silvermoon, voidstorm, guide('Season 2 encounters and group assignments', 'raids'), guide('How to place a personal crafting order', 'professions')],
      },
      {
        heading: 'Unlock Ascendant Venomstones',
        paragraphs: [
          'Near the Silvermoon Catalyst, do Orin Straylight’s Ancient Depths, Ancient Venom and Ascending with Venomstones. Then earn stones from qualifying Heroic or Mythic raid bosses, +10 or higher Keystones, Tier 11 Bountiful Delves, or the Champion reward chests from Nightmare hunts.',
          'Use 10 stones near the Catalyst for an eligible fully upgraded Season 2 Hero or Myth weapon, trinket, or necklace, or a maximum-quality Tidal Crafted item in one of those slots. Confirm the item in the upgrade interface before investing in a piece you may replace.',
        ],
        links: [silvermoon, guide('Reach Tier 11 Bountiful Delves', 'delves'), guide('Find an eligible Nightmare hunt', 'prey')],
      },
    ],
    related: ['dungeons', 'delves', 'raids'],
  },
  {
    slug: 'housing',
    title: 'WoW player housing, decor and neighborhood Endeavors',
    summary: 'Buy your first Midnight home, choose a neighborhood, build and share a room, and earn decor through Endeavors and collections.',
    updated,
    art: { src: '/src/audio-tours/art/stormwind-city.webp', caption: 'Take the Alliance housing portal from Stormwind', credit: 'Blizzard Entertainment' },
    quickStart: [
      'With Midnight on your account, start A House For You and take your faction’s portal from Stormwind or Orgrimmar.',
      'Use House Finder to visit a neighborhood before buying an open plot. Complete the introduction to unlock your housing tools.',
      'Use the Housing Dashboard to return home, inspect your decor catalog, and find the current neighborhood Endeavor.',
    ],
    sections: [
      {
        heading: 'Buy a house and visit it again',
        steps: [
          'On an eligible character, open the Housing Dashboard and follow A House For You. Use the portal room in Stormwind for Founder’s Point or Orgrimmar for Razorwind Shores.',
          'Open House Finder and choose a neighborhood. Visit it and walk from the town center to available plots. Check the plot’s approach, nearby features, and where friends are likely to buy.',
          'Interact with the marker on your chosen unowned plot and confirm the purchase. Follow the introduction inside the house and learn how to place an item before leaving.',
          'Return using the Housing Dashboard’s teleport or the capital’s portal. If you have two houses, check which one the Dashboard currently has selected.',
        ],
        links: [
          ['Founder’s Point map', '/midnight/eastern-kingdoms/founders-point/'],
          ['Stormwind City map · Alliance housing portal', '/midnight/eastern-kingdoms/elwynn-forest/stormwind-city/'],
          ['Orgrimmar map · Horde housing portal', '/midnight/kalimdor/durotar/orgrimmar/'],
        ],
      },
      {
        heading: 'Choose a neighborhood for how you play',
        table: {
          caption: 'Neighborhood choices',
          columns: ['Neighborhood', 'Best when', 'Check before buying'],
          rows: [
            ['Public', 'You want an available plot or an active hub without organizing a group.', 'Visit before buying. Check open plots if you want to live beside a friend.'],
            ['Guild', 'Your guild maintains a neighborhood and you want to build around guildmates.', 'Confirm access for the character you will use and whether your preferred plot is free.'],
            ['Charter', 'You want a private neighborhood organized by a group outside your guild.', 'Check membership and what the organizer expects before you commit.'],
          ],
        },
        paragraphs: [
          'A Warband can own a home in each faction’s neighborhood. Start on the side where friends are building or where you can more easily reach the hub. The house’s permissions control who can come inside. Review the visiting settings before sending someone over.',
        ],
      },
      {
        heading: 'Build your first room without wasting decor',
        steps: [
          'Open House Editor while on your plot. Find the starter items in your decor catalog and place one large piece first, leaving a clear path from the entrance.',
          'Use Basic mode for standard placement and snapping. Switch to Advanced mode when you need more control over height, rotation, or scale. Walk the room from the doorway after placing a large object.',
          'Open the floor plan if you need a new room or want to change the layout. Check the room budget and whether doorways line up. Current layouts can be shared with blueprints. Preview placement and review any missing decor before importing.',
          'Check whether you have a spare copy of the item in your decor storage before buying another. Remove unwanted pieces back into storage and replace them once you know how the room feels to walk through.',
        ],
      },
      {
        heading: 'Earn decor and raise your House Level',
        paragraphs: [
          'The catalog helps you look up items and their acquisition hints. Pick a specific object before committing to a dungeon or reputation grind. Learning new decor can earn House Experience. House Level unlocks options such as space and placement capacity. When you have enough experience, check the house-upgrade NPC in your neighborhood for the next level.',
        ],
        table: {
          caption: 'Where to look for the item you want',
          columns: ['Goal', 'Where to start'],
          rows: [
            ['General furniture and building pieces', 'Neighborhood vendors, expansion vendors, and the crafting interface. Check whether the piece is indoor or outdoor.'],
            ['A specific crafted item', 'Find the profession and recipe, then compare the Auction House with a personal order.'],
            ['Hunt trophies and Sin’dorei decor', 'Construct Ali’a in Astalor’s Sanctum. Check the relevant hunt achievement or Journey rank for the item.'],
            ['Endeavor decor', 'The event’s vendor in the neighborhood hub. Check which purchases unlock at community milestones.'],
          ],
        },
        links: [guide('Get decor from Prey hunts', 'prey'), guide('Midnight professions and crafting orders', 'professions')],
      },
      {
        heading: 'Contribute to an active Endeavor',
        steps: [
          'In the Housing Dashboard, choose the house you are working on and open its Endeavors tab. Check the active event and the time remaining.',
          'Read the personal task requirements and match them to plans you already have. Compare quick tasks inside the neighborhood with tasks you can complete while exploring or running group content.',
          'Spend Community Coupons at the event vendor once the relevant stock is available. Check your personal House Experience separately from the entire neighborhood’s progress toward unlocking rewards.',
        ],
        links: [['Founder’s Point neighborhood map', '/midnight/eastern-kingdoms/founders-point/']],
      },
    ],
    related: ['prey', 'professions', 'midnight'],
  },
  {
    slug: 'prey',
    title: 'WoW Midnight Prey unlocks, Nightmare hunts and rewards',
    summary: 'Find Astalor in Murder Row, track targets, survive Season 2 Torments, and earn gear, trophies, and the Preyhunter’s Fury mount.',
    updated,
    art: panorama('eversong', 'Eversong Woods is one of the Midnight hunting zones'),
    quickStart: [
      'At 90, go to Murder Row in Silvermoon and accept Prey: Astalor’s Initiative from Astalor Bloodsworn.',
      'Finish To the Sanctum! and choose a target from the Hunt Table. Start on Normal to learn the tracking loop.',
      'Pick Nightmare when you can survive ambushes while tracking. A completed Nightmare hunt can count toward a Hero-track World Vault option.',
    ],
    sections: [
      {
        heading: 'Find Astalor and unlock the Hunt Table',
        steps: [
          'In Silvermoon, open the city map and find the Prey icon over Murder Row. Astalor Bloodsworn starts the introductory quest at level 90.',
          'Complete the trail through To the Sanctum! to reach Astalor’s Hunt Table. The current Season 2 table offers Normal, Hard, and Nightmare contracts after the introduction. Take a contract before travelling to a hunting zone.',
          'Read the hunt preview for its target, zone, difficulty, modifiers, and Journey experience. Choose a zone where you can combine the hunt with other objectives. Normal hunts are available while leveling eligible alts after the account unlock.',
        ],
        links: [silvermoon, guide('How to reach Midnight at level 80 and 90', 'leveling')],
      },
      {
        heading: 'Track the target and finish the hunt',
        steps: [
          'Enter the zone named on your contract. Follow the hunt progress on the map and find Prey-specific World Quests, traps, or other hunt objectives. Enemy ambushes can also progress the hunt.',
          'If a trap is nearby, disarm it while clear of enemy packs. A captured trap can help drive off an ambush. Finishing an ambush advances tracking, while the final fight happens at the location revealed when your trail is complete.',
          'At the final marker, top up before engaging. Read the target’s active Torments, choose a safe place to fight, and have a defensive, an interrupt, and movement ready if your class provides them. Hard and Nightmare final encounters happen in a separate phase.',
          'After the kill, collect your reward and check the weekly World row. Without the Journey’s I Summon Thee perk, plan your own return to Astalor’s Sanctum to pick the next contract.',
        ],
        links: [eversong, zulaman, harandar, coast],
      },
      {
        heading: 'Choose a difficulty and plan for Torments',
        table: {
          caption: 'Season 2 hunt difficulty and gear',
          columns: ['Difficulty', 'Combat and reward', 'World Vault track at qualifying thresholds'],
          rows: [
            ['Normal', 'Other players can help in the outdoor fight. The direct gear is Adventurer.', 'Veteran'],
            ['Hard', 'Prepare for additional Torments during tracking and your private final encounter. The direct gear is Veteran.', 'Champion'],
            ['Nightmare', 'Expect stricter penalties and more pressure during tracking. The direct gear is Champion.', 'Hero'],
          ],
        },
        paragraphs: [
          'On Hard and Nightmare, read the effects listed on your specific contract. Avoid starting another pull while you are already under pressure. If you need time to wait for a cooldown, back away from a pack before interacting with a hunt objective. Stopping inside a hostile camp leaves you exposed to both normal enemies and an ambush.',
          'On the Coiled Isle, the Image of Astalor Bloodsworn can also enable Curse of the Isle. This is useful if you want the extra island objectives and rewards. Drop the curse before ordinary questing if the additional effects are slowing you down.',
        ],
        links: [coast, guide('How weekly Vault choices are calculated', 'gearing')],
      },
      {
        heading: 'Progress the Journey for gear, mounts, and decor',
        steps: [
          'Check the Journey reward preview on the Hunt Table. Your first four hunts of the week are the most valuable for progress, and low Journey ranks receive additional catch-up experience during those runs.',
          'If you want the Preyhunter’s Fury mount, raise the Preyhunter’s Journey to rank 10 and check Construct V’anore for the purchase. For housing trophies, check your Hard or Nightmare target achievement and then visit Construct Ali’a for available decor.',
          'At rank 9, Tier 6 or higher Bountiful Delve heavy trunks can supply Tormented Souls. Use one on a Nightmare hunt for progress and an opportunity at bonus Hero gear, subject to the weekly reward limit.',
          'After unlocking Ascending with Venomstones in Silvermoon, eligible Nightmare Champion gear chests can award Ascendant Venomstones. Collect those chests alongside your other weekly gearing activities.',
        ],
        links: [silvermoon, guide('Unlock Bountiful Delves and use keys', 'delves'), guide('Use new trophies and decor in your home', 'housing')],
      },
    ],
    related: ['gearing', 'delves', 'housing'],
  },
];
