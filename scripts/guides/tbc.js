const guide = (label, slug) => [label, `/guides/tbc-classic/${slug}/`];
const zone = (label, slug) => [label, `/burning-crusade/outland/${slug}/`];
const instance = (label, slug) => [label, `/atlas/retail/${slug}/`];
const art = (file, caption, credit = 'Blizzard Entertainment') => ({
  src: `/src/${file}`,
  caption,
  credit,
});

const shattrath = zone('Shattrath City map', 'terokkar-forest/shattrath-city');
const hellfire = zone('Hellfire Peninsula map', 'hellfire-peninsula');
const zangarmarsh = zone('Zangarmarsh map', 'zangarmarsh');
const nagrand = zone('Nagrand map', 'nagrand');
const shadowmoon = zone('Shadowmoon Valley map', 'shadowmoon-valley');
const netherstorm = zone('Netherstorm map', 'netherstorm');
const karazhan = instance('Karazhan floor maps', 'karazhan');
const zulaman = instance('Zul’Aman raid map', 'zulaman-tbc');
const isle = ['Isle of Quel’Danas map', '/burning-crusade/eastern-kingdoms/isle-of-queldanas/'];

const keyRows = [
  ['Hellfire Citadel', 'Honor Hold / Thrallmar', 'Flamewrought Key', 'Shattered Halls; Honor Hold or Thrallmar quests'],
  ['Coilfang Reservoir', 'Cenarion Expedition', 'Reservoir Key', 'The Steamvault; Cenarion Refuge quests'],
  ['Auchindoun', 'Lower City', 'Auchenai Key', 'Shadow Labyrinth; Arakkoa Feather turn-ins below Honored'],
  ['Tempest Keep dungeons', 'The Sha’tar', 'Warpforged Key', 'The Mechanar or The Botanica'],
  ['Caverns of Time', 'Keepers of Time', 'Key of Time', 'Old Hillsbrad Foothills; The Black Morass'],
];

export const tbcGuides = [
  {
    slug: 'attunements',
    title: 'Burning Crusade Classic Attunements',
    summary: 'Check the current Anniversary access rules for each raid and Heroic cluster, then get the keys your group needs.',
    updated: '2026-12-12',
    art: art('audio-tours/art/karazhan.webp', 'Karazhan in Deadwind Pass'),
    quickStart: [
      'Bring one Master’s Key holder to the Karazhan front gate.',
      'Buy a Heroic key at Honored or check for the corresponding account-bound pouch if a main can send it.',
      'Go straight to the entrance for Zul’Aman, Hyjal, or Black Temple on the current Anniversary phase.',
    ],
    sections: [
      {
        heading: 'What can you enter now?',
        paragraphs: [
          'These are the rules for Anniversary realms after the October 2026 Zul’Aman update. A locked door, an entrance you have to fly to, and an attunement checked on zoning in are three different problems. Ask the raid leader which one applies before signing up for an old quest chain.',
        ],
        table: {
          caption: 'Anniversary entry requirements',
          columns: ['Activity', 'Access', 'What to arrange'],
          rows: [
            ['Karazhan', 'The personal attunement was removed. The front gate still uses the Master’s Key.', 'Bring a key holder. Run the chain below if you want your own key.'],
            ['Gruul’s Lair, Magtheridon’s Lair and Zul’Aman', 'No entry attunement.', 'Meet at the correct raid portal and check your lockout.'],
            ['Serpentshrine Cavern and The Eye', 'The former entry quests were removed in later phases.', 'Swim into Coilfang Reservoir for Serpentshrine; arrange flying for The Eye.'],
            ['Mount Hyjal and Black Temple', 'Entry attunements removed with the Zul’Aman update.', 'Meet at the Caverns of Time or Black Temple portal.'],
            ['Outland Heroics', 'Level 70 and the relevant faction key for each player. Purchase threshold is Honored.', 'Check every character before the group travels.'],
            ['Sunwell Plateau and Magisters’ Terrace', 'Announced for 14 January 2027.', 'Magisters’ Terrace has its own Normal quest unlock for Heroic once open.'],
          ],
        },
        links: [karazhan, zulaman, guide('Plan your Heroic reputation and keys', 'reputation')],
      },
      {
        heading: 'The Master’s Key quest chain',
        steps: [
          'At level 68, talk to Archmage Alturus outside Karazhan. Finish Arcane Disturbances and Restless Activity in the nearby cellars. Follow Contact from Dalaran to Archmage Cedric, then Khadgar in Shattrath.',
          'Take Entry Into Karazhan into Normal Shadow Labyrinth. Open the Arcane Container near Murmur, kill the guardian, loot the First Key Fragment, and return to Khadgar.',
          'Accept The Second and Third Fragments. In the Steamvault look in the water near Hydromancer Thespia. In the Arcatraz look beyond Zereketh the Unbound, in the room with voidwalkers. Open each container, kill its guardian, and collect your fragment.',
          'Hand both fragments in to Khadgar and take The Master’s Touch. Complete the Caverns of Time introduction and Old Hillsbrad chain if Black Morass is still locked.',
          'Defend Medivh in the Black Morass, talk to him before leaving, and return to Khadgar to receive the Master’s Key.',
        ],
        links: [
          shattrath,
          instance('Shadow Labyrinth floor maps', 'shadow-labyrinth'),
          instance('The Steamvault floor map', 'the-steamvault'),
          instance('The Arcatraz floor maps', 'the-arcatraz'),
          ['The Black Morass map', '/burning-crusade/kalimdor/caverns-of-time/black-morass/'],
        ],
      },
      {
        heading: 'Locked dungeon doors and missing unlocks',
        table: {
          caption: 'Normal dungeon access fixes',
          columns: ['Problem', 'Fix'],
          rows: [
            ['Shattered Halls gate', 'Have a key holder or qualified Rogue open it. For your own key, loot the mold from Smith Gorlunk in Shadowmoon, then follow the faction hand-ins and temper it at a Fel Reaver corpse.'],
            ['Shadow Labyrinth gate', 'Loot the Shadow Labyrinth Key from the chest behind Talon King Ikiss in Sethekk Halls, or bring someone able to open the door.'],
            ['Arcatraz gate', 'Bring someone able to open it. To obtain your own key, follow the Netherstorm Consortium quest chain to A’dal’s How to Break Into the Arcatraz, then get the key shards from the Mechanar and Botanica.'],
            ['Black Morass portal', 'Complete the Steward of Time introduction, rescue Thrall in Old Hillsbrad, and finish the Return to Andormu hand-off. Check who has completed each step.'],
          ],
        },
        paragraphs: [
          'When a gate opens but your character still cannot zone in, verify the difficulty setting, your level, and the character’s eligibility. On Anniversary, Heroic key pouches still involve the receiving alt meeting the faction’s standing requirement. Check the pouch tooltip before buying or sending it.',
        ],
      },
    ],
    related: ['reputation', 'dungeons', 'karazhan', 'raids'],
  },
  {
    slug: 'gearing',
    title: 'Burning Crusade Classic Pre-Raid Gear Guide',
    summary: 'Build a level 70 raid set from guaranteed rewards, accessible dungeons, crafted pieces and badges. Pick targets by role.',
    updated: '2026-12-12',
    art: art('audio-tours/art/shattrath-city.webp', 'Shattrath City, home of the Badge of Justice vendor'),
    quickStart: [
      'Write down the three slots holding you back and choose a guaranteed upgrade for at least one.',
      'Pick one Normal dungeon or faction that can improve two slots or unlock your first Heroic.',
      'Compare G’eras’s current badge stock with the loot your raid already plans to pursue.',
    ],
    sections: [
      {
        heading: 'Set a target for your role',
        table: {
          caption: 'Early level 70 gear priorities',
          columns: ['Role', 'First target', 'What to check on the full set'],
          rows: [
            ['Plate tank', 'A shield, a survivable baseline, and a threat option. Check reputation gear and Normal dungeon plate before farming rare drops.', 'Defense and Resilience can contribute to crit protection. For a level 73 boss, 490 Defense skill is the usual plate benchmark if relying on Defense alone. Check your spec’s talents and any avoidance target separately.'],
            ['Feral tank', 'High-armor leather, stamina, and a suitable feral weapon. Save a separate Cat set if you swap roles regularly.', 'With full Survival of the Fittest, verify the remaining crit reduction from gear. Plate Defense targets do not transfer directly to Bears.'],
            ['Healer', 'Upgrade your weapon and trinkets. Compare Essence of the Martyr at G’eras and affordable socketed pieces.', 'Throughput, fight length, mana regeneration, and your group’s support. A fight you survive at full mana can justify a different set than one you barely finish.'],
            ['Caster damage', 'Look for a spell-damage weapon, hit pieces, and a useful trinket such as Icon of the Silver Crescent.', 'Use your spec’s hit talents and raid support before gemming. Some effects benefit one school or spell family only.'],
            ['Physical damage', 'Start with the relevant main-hand or ranged weapon. Compare the Ring of Blood and targeted level 70 Normal drops.', 'Hit, weapon speed, expertise where relevant, and set bonuses. Dual-wield white swings and special attacks do not share the same hit requirement.'],
          ],
        },
        links: [guide('Choose a class and role', 'classes'), ['Search item and loot sources', '/items/']],
      },
      {
        heading: 'Build a three-run route',
        steps: [
          'Pick a fixed reward first. Use the Ring of Blood if you still need a weapon. If you already did it, visit the quartermaster you are closest to unlocking and price a piece you will equip immediately.',
          'Choose a place where several results help. Steamvault is a good candidate when it has both useful drops and unfinished Cenarion Expedition reputation for you. Tell the group if you need a quest item or optional objective.',
          'After two or three runs, reassess. If all but one drop has stopped being useful, switch to a different dungeon, a badge purchase, or a craft you can finish. Save targeted farms for pieces that change your performance.',
        ],
        links: [guide('Run the Ring of Blood', 'quests'), instance('Find the Steamvault', 'the-steamvault'), guide('Choose your next dungeon', 'dungeons')],
      },
      {
        heading: 'Farm and spend Badges of Justice',
        paragraphs: [
          'Heroic bosses award Badges of Justice. In the current Anniversary phase, bosses in Karazhan, Gruul’s Lair, Magtheridon’s Lair, Serpentshrine Cavern, The Eye and Zul’Aman also award them. Doomlord Kazzak and Doomwalker are additional sources if a raid is already forming. Run the places your group can reliably clear and that still offer upgrades.',
          'Find G’eras on the upper level of the Terrace of Light in Shattrath. Screen the list for a strong weapon, trinket or armor piece in a slot your upcoming raid rarely drops. Budget gems and enchants alongside the item. The final-phase island badge vendors depend on the Isle of Quel’Danas campaign and its realm-wide unlocks.',
        ],
        links: [shattrath, guide('Plan a Karazhan badge run', 'karazhan'), guide('Compare raid sizes and rewards', 'raids')],
      },
      {
        heading: 'Check the set before the invite',
        bullets: [
          'Repair, train any missing spell ranks, and practice with an unfamiliar weapon before raid night.',
          'Gem and enchant the pieces you will wear. Check meta requirements and whether a socket bonus is worth pursuing.',
          'Carry a role-appropriate food buff and potion, plus a set for an assigned resist or off-spec job. Confirm that the encounter actually calls for that set before buying it.',
          'If you are replacing PvP pieces, compare the complete PvE set after each swap. Plenty of stamina cannot make up for a missing role-critical threshold.',
        ],
        links: [guide('Price crafted equipment and consumables', 'professions')],
      },
    ],
    related: ['dungeons', 'reputation', 'professions', 'raids'],
  },
  {
    slug: 'classes',
    title: 'Choosing a Class in Burning Crusade Classic',
    summary: 'Compare all nine classes, choose a dungeon or raid job, and test it before committing gold to your build.',
    updated: '2026-12-12',
    art: art('audio-tours/titles/raid-the-eye.webp', 'Tempest Keep', 'WoWCosmos Original Art'),
    quickStart: [
      'Choose your friends’ realm and faction first. Blood Elves bring Paladins to Horde, and Draenei bring Shamans to Alliance.',
      'Pick one responsibility you enjoy doing every pull: positioning, triage, control, or sustained damage.',
      'Try a dungeon in the intended role before buying a second set or committing to a craft.',
    ],
    sections: [
      {
        heading: 'Compare all nine classes',
        table: {
          caption: 'Class roles and group responsibilities',
          columns: ['Class', 'Likely group job', 'What to practice'],
          rows: [
            ['Druid', 'Feral tank or melee, Balance ranged, Restoration healing.', 'Swap humanoid/animal forms cleanly. Plan the set for your assigned job and save Rebirth for the call.'],
            ['Hunter', 'Ranged damage, traps, pet utility and Misdirection.', 'Place a trap outside splash damage, manage pet pathing, and redirect a pull to the tank.'],
            ['Mage', 'Ranged damage, Polymorph and caster control.', 'Keep a marked target sheeped, interrupt its replacement cast when needed, and kite without pulling the next pack.'],
            ['Paladin', 'Protection tank, Holy healing or Retribution melee.', 'Manage blessings and mana; decide who covers the first dangerous target in a spread-out pull.'],
            ['Priest', 'Holy or Discipline healing, Shadow ranged support.', 'Practice dispels and mana management. Shadow can provide party mana through Vampiric Touch, which influences raid setup.'],
            ['Rogue', 'Melee damage, Sap, Kick, stuns and lockpicking.', 'Learn a priority interrupt and set up a Sap without putting the party in combat.'],
            ['Shaman', 'Elemental ranged, Enhancement melee or Restoration healing.', 'Plan each party’s totems; coordinate the raid-wide Bloodlust or Heroism window on Anniversary.'],
            ['Warlock', 'Ranged damage, curses, Healthstones and Soulstones.', 'Assign curses before a boss and avoid sending a pet or loose fear into adjacent enemies.'],
            ['Warrior', 'Protection tank, Arms or Fury melee.', 'Use rage without starving the next interrupt, taunt swap or defensive.'],
          ],
        },
      },
      {
        heading: 'Pick a tank by the pulls you enjoy',
        paragraphs: [
          'Start with Protection Paladin for frequent pack tanking and Consecration. Practice gathering ranged enemies around a corner and pace your mana between pulls. A Protection Warrior emphasizes stance, rage and active control. A Feral Druid is a good choice if your roster regularly needs you to tank one fight and deal melee damage on the next; carry gear for each job.',
          'On your first Normal run, practice a clean pull of several targets and a deliberate pickup of one loose mob. Ask the healer whether they had time to drink and ask the party which enemy escaped. That gives you two concrete improvements before Heroics.',
        ],
        links: [guide('Practice in a Normal dungeon', 'dungeons'), guide('Prepare your first tank set', 'gearing')],
      },
      {
        heading: 'Pick a healer by how you handle damage',
        paragraphs: [
          'Try Holy Paladin for repeated tank healing, Restoration Druid for maintaining healing-over-time effects while moving, Restoration Shaman for healing nearby allies with Chain Heal, or Priest for a wide range of direct heals, group healing and shields. Group spacing changes each healer’s options, so try a boss with steady tank damage and another with frequent party damage.',
          'Before the pull, agree who dispels each effect. After the fight, diagnose the first death: range, an avoidable hit, a missed dispel, or a gap in healing. Treat mana as a separate problem and check whether your group can be ready for the next pull.',
        ],
      },
      {
        heading: 'Give damage players a second job',
        paragraphs: [
          'A good dungeon application tells the leader what you cover in addition to damage. Name a Polymorph target, Kick rotation, trap, dispel, fear, or totem. Learn which creature types accept it and what breaks it. During the run, keep useful bindable abilities ready even when they are absent from your single-target rotation.',
          'If you mostly play solo, try one pet class and one melee or hybrid class against a small mixed pack. Count recovery time after the fight, including drinks and pet healing. For Arena, also test whether you like your class when focused rather than when free to attack.',
        ],
        links: [guide('Choose an Arena bracket and opening plan', 'pvp'), guide('Find a 58–70 route', 'leveling')],
      },
    ],
    related: ['leveling', 'gearing', 'pvp', 'dungeons'],
  },
  {
    slug: 'dungeons',
    title: 'Burning Crusade Classic Dungeon Routes',
    summary: 'Find every Outland dungeon cluster, choose a wing for your level and reputation, and plan a clean first Heroic.',
    updated: '2026-12-12',
    art: art('audio-tours/art/dark-portal.webp', 'The Dark Portal to Outland'),
    quickStart: [
      'Pick your wing before traveling. Several dungeon names share one complex.',
      'For a Heroic, be level 70, set the difficulty, and verify each character’s key and travel access.',
      'Mark a kill target and a control target on the first dangerous pack.',
    ],
    sections: [
      {
        heading: 'Find the right wing and entrance',
        table: {
          caption: 'Normal dungeon planning levels and entrances',
          columns: ['Cluster', 'Leveling wings', 'Late wings and travel'],
          rows: [
            ['Hellfire Citadel · Hellfire Peninsula', 'Hellfire Ramparts (60–62), Blood Furnace (61–63).', 'Shattered Halls (70) has a physical gate. Check your wing before meeting at the Citadel.'],
            ['Coilfang Reservoir · Zangarmarsh', 'Slave Pens (62–64), Underbog (63–65).', 'Steamvault (68–70). Swim down into the structure in Serpent Lake and take the portal for your wing.'],
            ['Auchindoun · Terokkar Forest', 'Mana-Tombs (64–66), Auchenai Crypts (65–67), Sethekk Halls (67–69).', 'Shadow Labyrinth (70) has a locked entrance. Mana-Tombs Normal builds Consortium standing; other relevant Auchindoun wings build Lower City.'],
            ['Caverns of Time · Tanaris', 'Old Hillsbrad Foothills (66–68).', 'Black Morass (68–70). Complete the introductory quest and Old Hillsbrad hand-offs to unlock it.'],
            ['Tempest Keep · Netherstorm', 'The Mechanar is an option in the late 60s for a prepared party.', 'Mechanar, Botanica, Arcatraz (plan for 70). Fly to the dungeon’s own platform; Arcatraz also has a gate.'],
            ['Magisters’ Terrace · Isle of Quel’Danas', 'Level 70, announced with the Sunwell phase on 14 January 2027.', 'Do its Normal quest chain to unlock Heroic when the phase opens.'],
          ],
        },
        links: [
          instance('Hellfire Ramparts floor maps', 'hellfire-ramparts'),
          instance('Blood Furnace floor map', 'the-blood-furnace'),
          instance('Shattered Halls floor map', 'the-shattered-halls'),
          instance('Shadow Labyrinth floor map', 'shadow-labyrinth'),
          netherstorm,
          isle,
        ],
      },
      {
        heading: 'Three Normal runs that unlock something',
        bullets: [
          'Start in Ramparts while questing in Hellfire. Ask your faction hub for the dungeon objective involving the three bosses. Stay through the turn-in before moving to Blood Furnace.',
          'Run Steamvault when you need Cenarion Expedition standing or a Karazhan fragment. On the way to Warlord Kalithresh, activate the control panels after the two preceding bosses. On Kalithresh, switch damage promptly to the tank he starts channeling from.',
          'At Sethekk Halls, loot the key chest behind Talon King Ikiss if you intend to open Shadow Labyrinth. When Ikiss begins Arcane Explosion, use a pillar to break line of sight; go in together again once it ends.',
        ],
        links: [instance('Steamvault floor map', 'the-steamvault'), guide('Check keys, gates and prerequisites', 'attunements')],
      },
      {
        heading: 'A first-Heroic pull plan',
        steps: [
          'Choose a familiar map, then check everyone’s key, level, gate access and difficulty before leaving. At the entrance, agree on kill and crowd-control marks and name the first interrupt.',
          'Keep crowd control away from cleave. Pull ranged enemies behind a corner while the group stays out of their line of sight. On packs with several lethal casts, give the second interrupt to a different player.',
          'If a pull fails, identify the first dangerous enemy that stayed loose or cast freely. Change its mark, pull location, or interrupt order. Let the healer recover before repeating the pull.',
          'For a reputation farm, record the faction and rank gained on the summary before resetting. If you have reached a Normal wing’s reputation cap, switch wings or finish outdoor quests.',
        ],
        links: [guide('Match your key to the quartermaster', 'reputation'), guide('Pick gear worth running for', 'gearing')],
      },
      {
        heading: 'Handle the Caverns of Time events',
        paragraphs: [
          'In Old Hillsbrad, handle the barrel objectives before talking to Thrall. Tell the group if a player still has to pick up the escort quest. Stick with Thrall, clear ambushes close to the escort, and do the final hand-off so Black Morass can open.',
          'In Black Morass, assign one player to pick up and clear smaller adds that head toward Medivh. The rest handle the current portal guardian and maintain pace. Save larger cooldowns for the boss portals. When the event ends, check for Medivh quest turn-ins before anyone hearths.',
        ],
        links: [
          ['Old Hillsbrad Foothills map', '/burning-crusade/kalimdor/caverns-of-time/old-hillsbrad-foothills/'],
          ['Black Morass map', '/burning-crusade/kalimdor/caverns-of-time/black-morass/'],
        ],
      },
    ],
    related: ['attunements', 'reputation', 'leveling', 'gearing'],
  },
  {
    slug: 'leveling',
    title: 'Burning Crusade Classic Leveling Through Outland',
    summary: 'Follow a level 58–70 route with hub names, dungeon detours, and a short plan for what to do the day you reach 70.',
    updated: '2026-12-12',
    art: art('lore-hellfire-peninsula.webp', 'Hellfire Peninsula and the Dark Portal', 'Peter Lee / Blizzard Entertainment'),
    quickStart: [
      'Cross the Dark Portal at level 58 and learn the flight path at Honor Hold or Thrallmar.',
      'Move between hubs when quests turn orange or thin out, and use Normal dungeons that already fit your route.',
      'Keep 900 gold as a planning target for your first flying skill and mount at 70.',
    ],
    sections: [
      {
        heading: 'Dark Portal to your first flight path',
        steps: [
          'Travel to the Blasted Lands and enter the Dark Portal from level 58. Talk to your faction’s arrival NPC, then take the flight to Honor Hold on Alliance or Thrallmar on Horde.',
          'Learn the local flight path, bind your hearthstone, and finish nearby yellow quests in one loop per turn-in. In heavily contested areas, take a different loop or run Ramparts with a level-appropriate party.',
          'Check your time per fight after the first quest batch. If you need to drink, eat or heal after every kill, compare weapon and spell upgrades or finish another level in Azeroth before returning.',
        ],
        links: [hellfire, instance('Hellfire Ramparts map', 'hellfire-ramparts')],
      },
      {
        heading: 'A flexible 58–70 route',
        table: {
          caption: 'Main hubs and practical dungeon detours',
          columns: ['Level band', 'Quest hubs to try', 'Dungeon or milestone'],
          rows: [
            ['58–62', 'Honor Hold or Thrallmar, then Temple of Telhamat on Alliance or Falcon Watch on Horde.', 'Hellfire Ramparts and Blood Furnace as group and objectives permit.'],
            ['61–64', 'Cenarion Refuge, plus Telredor on Alliance or Zabra’jin on Horde.', 'Slave Pens or Underbog. Learn the Coilfang entrance while you are nearby.'],
            ['63–66', 'Shattrath, Allerian Stronghold or Stonebreaker Hold, and the Bone Wastes around Auchindoun.', 'Mana-Tombs or Auchenai Crypts. Pick Aldor or Scryers after checking rewards.'],
            ['65–68', 'Telaar or Garadar in Nagrand, plus the Nesingwary Safari and the Ring of Blood.', 'Assemble the Ring of Blood group at level 65. Run Old Hillsbrad when you want Black Morass access.'],
            ['66–69', 'Sylvanaar or Thunderlord Stronghold in Blade’s Edge Mountains.', 'Switch zones if elite quests or long flights interrupt your loop. Sethekk Halls is an option.'],
            ['68–70', 'Area 52 and the Stormspire in Netherstorm, or Shadowmoon’s faction and Shattrath-aligned hubs.', 'Steamvault, Sethekk Halls or Black Morass. Keep enough gold for repairs, training and flying.'],
          ],
        },
        links: [
          zangarmarsh, shattrath, nagrand,
          zone('Blade’s Edge Mountains map', 'blades-edge-mountains'),
          netherstorm, shadowmoon,
        ],
      },
      {
        heading: 'When a dungeon is worth the trip',
        paragraphs: [
          'Use the group finder while you quest. Accept a run when you have nearby objectives, a good gear target, or reputation you will use. After the run, turn in at the next hub rather than making the party wait on several errands. A premade can chain runs, but a group still recruiting at the far end of Outland may lose more time than it gains.',
          'If optimizing for a future reputation reward, use early dungeons while their mobs still grant standing, then use quests and the higher-level wings for later ranks. If your only goal is an Anniversary Heroic key, Honored is enough for the current vendor purchase. Skip extra Normal runs when you have already reached your first target.',
        ],
        links: [guide('Choose Normal dungeon wings by level', 'dungeons'), guide('Find each reputation cap and key', 'reputation')],
      },
      {
        heading: 'Your first evening at 70',
        steps: [
          'Train flying in Shadowmoon Valley as soon as the budget allows. It opens access to the Tempest Keep platforms and makes Outland routes easier to finish.',
          'Choose one faction key and one weak gear slot. Combine the two in a Normal dungeon or an unfinished quest loop.',
          'Set your goal for the next session: a Heroic with friends, a Karazhan learning run, or a weapon and Resilience set for PvP. Save expensive enchants for pieces you expect to keep.',
        ],
        links: [guide('Find the flying trainer and mount vendor', 'flying'), guide('Plan your first raid set', 'gearing'), guide('Prepare for Karazhan', 'karazhan')],
      },
    ],
    related: ['quests', 'dungeons', 'flying', 'gearing'],
  },
  {
    slug: 'professions',
    title: 'Burning Crusade Classic Professions and Crafting',
    summary: 'Pick an Outland profession pair, plan the 300–375 climb, and decide which gear to craft, commission, or buy.',
    updated: '2026-12-12',
    art: art('audio-tours/art/shattrath-city.webp', 'Shattrath City, a stop for Outland crafting and faction rewards'),
    quickStart: [
      'Choose an actual set piece, recipe, or material route before leveling a craft.',
      'Check the recipe’s reputation, binding rule, and profession requirement in game.',
      'Price the next band of skill points separately from the finished item.',
    ],
    sections: [
      {
        heading: 'Choose a profession pair for your goal',
        table: {
          caption: 'Useful combinations in Outland',
          columns: ['Goal', 'Pair to try', 'First check'],
          rows: [
            ['Gold while questing', 'Herbalism + Skinning, or Mining + Skinning.', 'You can process ore or herbs along your route. Choose materials that sell in convenient stacks on your realm.'],
            ['Consumables', 'Herbalism + Alchemy.', 'Compare a spec you can use regularly with the cost of one week’s flasks, elixirs and potions.'],
            ['Sockets', 'Mining + Jewelcrafting.', 'Check which cuts your spec wants and where to learn them. Keep the first gems you can use if the market for them is weak.'],
            ['Cloth damage or healing', 'Tailoring + Enchanting or a gathering profession.', 'Compare Spellfire, Shadoweave and Mooncloth item tooltips. Check school bonuses, specialization, binding and recipes before choosing.'],
            ['Personal weapons or group utility', 'Mining + Blacksmithing or Engineering; Skinning + Leatherworking for leather/mail and drums.', 'Check the chosen item’s skill/equip requirements, fees and materials. A blacksmithing specialty is an investment in a specific weapon line.'],
          ],
        },
      },
      {
        heading: 'Train for Outland and buy one band at a time',
        steps: [
          'Check your current skill, then visit an Outland Master trainer in a faction hub or Shattrath where your profession allows. Some Outland training starts below skill 300; the expanded cap is 375.',
          'Write down the next reliable recipe, the cost per craft, and which materials you will recover or reuse. Orange recipes are reliable for skill points; yellow and green may take multiple attempts.',
          'Buy one short batch. Train or switch recipes when a better option opens up. Save scarce materials for upgrades or reliable skill-ups instead of burning through them at green.',
          'Before leaving for a dungeon, check whether its reputation opens your next recipe. Add that vendor visit and turn-in to your travel plan.',
        ],
        links: [hellfire, shattrath, guide('Find reputation rewards and vendors', 'reputation')],
      },
      {
        heading: 'Check binding, cooldowns and current material rules',
        bullets: [
          'Open the recipe and finished item separately. A tradeable pattern can teach a bind-on-pickup craft, and a tradeable item can still require a profession or specialization to equip.',
          'Ask about cooldowns, quantities, expected fees, and who provides rarer reagents before handing over materials. Count gathered materials at the price you could sell them for.',
          'On Anniversary after the Zul’Aman update, Primal Nether and Nether Vortex are tradeable. G’eras also sells Nether Vortex for badges. Compare one finished craft with the cost of each acquisition route.',
          'Talk to faction quartermasters for new Greater Drums and related Leatherworking recipes from the Zul’Aman update. Inspect what the item requires to use and whether your group already has coverage.',
        ],
        links: [guide('Plan a badge budget for gear and reagents', 'gearing'), ['Look up the finished item', '/items/']],
      },
      {
        heading: 'Secondary skills and a weekly shopping list',
        paragraphs: [
          'Use Cooking and Fishing if you can routinely restock the food you equip. Check The Rokk in Lower City for the cooking daily and Old Man Barlo at Silmyr Lake in Terokkar Forest for the fishing daily when eligible. Carry First Aid supplies for self-recovery between pulls if your leveling route can spare the cloth.',
          'Make a list for the next three sessions: one main-stat food or role alternative, one potion, suitable long-duration buffs, and one craft with a purchase limit. Recheck auctions before topping up. Inventory costs less when it turns into gear or gets used.',
        ],
        links: [zone('Terokkar Forest map', 'terokkar-forest'), guide('Find Outland quest hubs and faction hand-offs', 'quests')],
      },
    ],
    related: ['gearing', 'reputation', 'leveling', 'flying'],
  },
  {
    slug: 'pvp',
    title: 'Burning Crusade Classic PvP and Arena',
    summary: 'Assemble a first Resilience set, check what Honor and Arena Points can buy in Season 3, and plan each match with your team.',
    updated: '2026-12-12',
    art: art('audio-tours/art/nagrand.webp', 'Nagrand, home to the Ring of Trials arena'),
    quickStart: [
      'Get a PvP trinket and compare low-cost Resilience gear before entering rated matches.',
      'Look up the vendor price and marks for the single item you intend to buy next.',
      'Choose one bracket, one opener, and one defensive plan to practice for a session.',
    ],
    sections: [
      {
        heading: 'Honor, Arena Points, and your first purchases',
        table: {
          caption: 'Season 3 gearing routes on Anniversary',
          columns: ['Route', 'What it gets you', 'First choice'],
          rows: [
            ['Outland reputation vendors', 'Starter PvP pieces for eligible armor sets. Check standing and set bonuses.', 'Fill one or two weak slots if the faction and gold cost are already within reach.'],
            ['Honor and battleground marks', 'PvP trinket, Honor sets or older pieces, and Vindicator off-pieces. Some items ask for marks as well.', 'Buy the trinket if you cannot break control, then target slots where you gain Resilience without losing your ability to finish a target.'],
            ['Rated Arena', 'Arena Points on reset if you qualify; Vengeful Gladiator gear is the Season 3 line.', 'Check the season’s rating and weekly eligibility in the PvP interface before planning around a purchase.'],
          ],
        },
        paragraphs: [
          'Anniversary Arena Season 3 is the current season. Season 4 is expected with the Sunwell update cycle; check the PvP panel for the reset and vendor change before spending. Keep PvE gear for dungeons, and equip your PvP gear before queueing.',
        ],
        links: [guide('Match Outland factions to their vendors', 'reputation'), guide('Compare a separate PvE set', 'gearing')],
      },
      {
        heading: 'Find a team and pick a bracket',
        bullets: [
          'Start in 2v2 with one partner if you want a repeatable plan with fewer moving parts. Agree who creates a kill window and who stops the other team’s recovery.',
          'In 3v3, name the player who starts the control chain, the one who follows it, and the person responsible for peeling pressure off your healer.',
          'In 5v5, appoint one target caller and call swaps before spending offensive cooldowns. Know who stops the first enemy cast and who can follow.',
          'Practice using corners and pillars. A partner standing out of sight is unable to heal or interrupt for you even if the target looks close.',
        ],
      },
      {
        heading: 'A repeatable Arena opener',
        steps: [
          'Before the gates open, choose a likely first target and one swap target. Call whose crowd control opens the window and where you will retreat if your team is pressured.',
          'Once you see their lineup, revise the plan aloud. Track PvP trinket use and overlapping control from your own team. Stop a chase if it places you outside your healer’s range.',
          'Use burst once your group agrees the target can stay controlled and the defensive you were waiting for is down. If it fails, reset near a pillar and call the next available tool.',
          'After a loss, review the first forced defensive and the ten seconds leading up to it. Change one positioning or cooldown decision for the next game.',
        ],
      },
      {
        heading: 'Queue the battleground that teaches your next skill',
        table: {
          caption: 'What to practice while earning Honor',
          columns: ['Battleground', 'Useful assignment'],
          rows: [
            ['Warsong Gulch', 'Escort or intercept the flag carrier. Practice saving movement or crowd control for the enemy’s next approach.'],
            ['Arathi Basin', 'Hold a node and call incoming numbers early. Stop the capture before chasing a low-health player off the flag.'],
            ['Eye of the Storm', 'Check controlled towers before chasing the center flag. Help on a nearby tower when the center fight cannot progress.'],
            ['Alterac Valley', 'Follow the group’s objective and watch towers. Learn how to disengage and regroup rather than drifting into isolated fights.'],
          ],
        },
        links: [guide('Compare class control and support tools', 'classes')],
      },
    ],
    related: ['classes', 'reputation', 'gearing'],
  },
  {
    slug: 'quests',
    title: 'Burning Crusade Classic Outland Quest Routes',
    summary: 'Complete practical Hellfire and Shattrath quest circuits and all six Ring of Blood fights in one visit.',
    updated: '2026-12-12',
    art: art('audio-tours/art/nagrand.webp', 'Nagrand’s questing grounds'),
    quickStart: [
      'Pick up quests for one part of a zone, complete those objectives together, then return for the next batch.',
      'In Shattrath, follow the City of Light tour before committing to Aldor or Scryers.',
      'At 65, meet Gurgthock in northern Nagrand with a group and finish all six Ring of Blood rounds.',
    ],
    sections: [
      {
        heading: 'Quest circuits from the Hellfire faction hubs',
        table: {
          caption: 'Where to gather quests and when to move',
          columns: ['Start', 'First circuits', 'When to change course'],
          rows: [
            ['Alliance · Honor Hold', 'Pick up hold quests and learn the flight path. Use the area around Expedition Point for portal-side objectives and make separate trips toward the Path of Glory or western hubs.', 'When quests lead west, connect Temple of Telhamat and its flight path.'],
            ['Horde · Thrallmar', 'Pick up Thrallmar’s nearby fel orc and demon objectives. Use Spinebreaker Post for the southeastern loop instead of returning to Thrallmar after every objective.', 'When quests send you west, make Falcon Watch a hub.'],
            ['Both factions · Hellfire Citadel', 'Collect your faction’s dungeon quest before the Ramparts group forms. Finish nearby outdoor objectives while you wait.', 'Move into Zangarmarsh when Hellfire travel takes longer than the remaining quest batch.'],
          ],
        },
        links: [hellfire, zangarmarsh, instance('Hellfire Ramparts entrance and floors', 'hellfire-ramparts')],
      },
      {
        heading: 'Shattrath, City of Light, and your allegiance',
        steps: [
          'Find a Haggard War Veteran just inside Shattrath and take the introduction to A’dal. Talk to Khadgar and accept City of Light.',
          'Stay with Khadgar’s Servant until the tour completes, then return to Khadgar. Learn the city flight path while you are there.',
          'Compare Aldor and Scryer shoulder enchants, pre-raid gear, and profession recipes before taking the allegiance follow-up. Raising one side lowers the other.',
          'Pick up your faction’s follow-up quests before leaving Shattrath. For nearby leveling, route through the Cenarion Thicket and your Terokkar faction hub, or take the road into Nagrand.',
        ],
        links: [
          shattrath,
          zone('Terokkar Forest map', 'terokkar-forest'),
          guide('Compare Aldor and Scryer turn-ins', 'reputation'),
          ['Learn about the Aldor', '/guides/field-guide/factions/aldor/'],
        ],
      },
      {
        heading: 'All six Ring of Blood rounds',
        paragraphs: [
          'At level 65, recruit a tank, healer and damage players. Meet Gurgthock at the Laughing Skull Ruins in northern Nagrand, around 43,21. Wait for every quest-eligible player to accept each round and stay in the ring together. Turn in between rounds.',
        ],
        table: {
          caption: 'Ring of Blood fight order',
          columns: ['Round', 'Group cue'],
          rows: [
            ['1 · Brokentoe', 'Tank takes first contact. Keep the group away from the next pull while you establish positions.'],
            ['2 · The Blue Brothers', 'Mark one target to kill first and keep the second under control.'],
            ['3 · Rokdar the Sundered Lord', 'Leave room around the tank; keep the mob away from the ring edge.'],
            ['4 · Skra’gath', 'Hold the boss in reach of the healer and compare damage-school options if your normal spells are ineffective.'],
            ['5 · Warmaul Champion', 'Let the tank establish the pull and take the time to refill mana before the final round.'],
            ['6 · Mogor', 'Expect him to rise again. Stay in position until the quest registers the kill.'],
          ],
        },
        links: [nagrand, guide('Compare the weapon with your pre-raid gear plan', 'gearing')],
      },
      {
        heading: 'Recover a missing quest step',
        bullets: [
          'Check the previous objective and turn-in before searching for the next NPC. A quest item in your bags can be the first step of a new chain.',
          'If a group kill did not count, compare everyone’s exact objective name and check who was in range or on the relevant step. Repeat the one round you need, rather than restarting the entire circuit.',
          'If the next chain sends you into an area above your level, leave it in the log and route elsewhere. Use the named hub and flight path to resume it later.',
        ],
        links: [guide('Continue your 58–70 leveling route', 'leveling')],
      },
    ],
    related: ['leveling', 'reputation', 'gearing', 'flying'],
  },
  {
    slug: 'raids',
    title: 'Burning Crusade Classic Raid Progression',
    summary: 'Choose a 10- or 25-player raid, map its entrance, and assign the mechanics that most often stop a first clear.',
    updated: '2026-12-12',
    art: art('audio-tours/titles/raid-black-temple.webp', 'Black Temple in Shadowmoon Valley', 'WoWCosmos Original Art'),
    quickStart: [
      'For 10 players, build a Karazhan or Zul’Aman roster before looking for a 25-player clear.',
      'Pick the boss you want to reach and the loot rule before accepting invites.',
      'Check the map, access rule, and fight assignments before anyone pulls.',
    ],
    sections: [
      {
        heading: 'Raid size, location, and progression',
        table: {
          caption: 'Burning Crusade raid roster',
          columns: ['Raid', 'Group and entrance', 'Why run it'],
          rows: [
            ['Karazhan', '10 · Deadwind Pass', 'Tier 4 tokens, Badges of Justice and Violet Eye rings. Familiar first raid for a small group.'],
            ['Gruul’s Lair', '25 · Blade’s Edge Mountains', 'Two bosses, Tier 4 and trinket targets. Teaches movement spacing and assigned tanking.'],
            ['Magtheridon’s Lair', '25 · Hellfire Citadel', 'Single boss, Tier 4 and badges. Assign cube clickers before the raid enters.'],
            ['Serpentshrine Cavern', '25 · Coilfang Reservoir, Zangarmarsh', 'Tier 5 and chance at later gear. Set the Hydross resistance tank assignments before traveling.'],
            ['The Eye', '25 · Tempest Keep, Netherstorm', 'Tier 5, four encounters and Ashes of Al’ar from Kael’thas. Make sure everybody can reach the platform.'],
            ['Battle for Mount Hyjal', '25 · Caverns of Time, Tanaris', 'Tier 6, wave defense and Scale of the Sands reputation. Bring enough area damage and control for waves.'],
            ['Black Temple', '25 · Shadowmoon Valley', 'Tier 6 and Ashtongue Deathsworn rewards. Confirm any Shadow Resistance set needs for Mother Shahraz with the leader.'],
            ['Zul’Aman', '10 · Ghostlands', 'Badges, 10-player catch-up gear and a timed Amani War Bear run.'],
            ['Sunwell Plateau', '25 · Isle of Quel’Danas, opening 14 January 2027', 'Six final-tier bosses. Check island progression and the actual raid unlock before travel.'],
          ],
        },
        links: [
          karazhan, zulaman,
          instance('Gruul’s Lair map', 'gruuls-lair'),
          instance('Magtheridon’s Lair map', 'magtheridons-lair'),
          instance('Serpentshrine Cavern map', 'serpentshrine-cavern'),
          instance('The Eye map', 'the-eye'),
          ['The Battle for Mount Hyjal map', '/burning-crusade/kalimdor/caverns-of-time/battle-for-mount-hyjal/'],
          instance('Black Temple floor maps', 'black-temple'),
          isle,
        ],
      },
      {
        heading: 'First pull assignments for Tier 4',
        table: {
          caption: 'Short raid calls for the two early 25-player raids',
          columns: ['Encounter', 'Before pull', 'During the wipe-prone mechanic'],
          rows: [
            ['High King Maulgar', 'Name a tank and healer for each assigned target and agree on kill order. Give Krosh to a Mage who can steal Spell Shield.', 'Control the heal casts and keep Maulgar’s Whirlwind clear of the rest of the raid.'],
            ['Gruul', 'Establish an off-tank for Hurtful Strike; spread ranged players across safe space.', 'After Ground Slam, spread further before Shatter. Avoid cave-ins when moving and use defensives as Growth builds.'],
            ['Magtheridon', 'Assign five cube clickers and enough backups to cover the next Blast Nova after the debuff.', 'Interrupt and kill the channelers. On the Blast Nova call, click together and hold until the cast is stopped; avoid cave-ins as the room collapses.'],
          ],
        },
        links: [['Inspect Magtheridon’s lair floor', '/atlas/retail/magtheridons-lair/']],
      },
      {
        heading: 'Choose a safe progression target',
        paragraphs: [
          'If you can field ten people, alternate a Karazhan badge run with a regular Zul’Aman clear. Keep loot that solves a specific problem for the 25-player group. Move to a timer attempt only when your group can pull the first four Zul’Aman wings without unplanned stops.',
          'For a new 25-player roster, rehearse a short raid first. For a longer night, assign resistance sets, add control, interrupts and defensive timers ahead of time. In The Eye, assign legendary weapon users and duties before Kael’thas. At Hyjal, assign wave pickup locations and a caller for missed targets. Give both fights explicit recovery plans after the first error.',
        ],
        links: [
          guide('Learn the Karazhan floors and bosses', 'karazhan'),
          guide('Lead a Zul’Aman clear or bear run', 'zulaman'),
          guide('Check your raid travel and entry requirements', 'attunements'),
        ],
      },
      {
        heading: 'Before the Sunwell update',
        paragraphs: [
          'The final Anniversary raid opens on 14 January 2027. Use the current phase to prepare stable groups and target upgrades from Zul’Aman, badge vendors, Hyjal and Black Temple. Make a separate plan for the island: finish the Shattered Sun campaign objectives available to your realm and use the Normal Magisters’ Terrace quest route when it opens.',
        ],
        links: [instance('Sunwell Plateau raid map', 'sunwell-plateau'), instance('Magisters’ Terrace dungeon map', 'magisters-terrace'), guide('Choose a badge route and upgrade plan', 'gearing')],
      },
    ],
    related: ['attunements', 'gearing', 'karazhan', 'zulaman'],
  },
  {
    slug: 'reputation',
    title: 'Burning Crusade Classic Reputation and Heroic Keys',
    summary: 'Find all five Heroic key vendors, choose efficient reputation routes, and compare Aldor and Scryer turn-ins.',
    updated: '2026-12-12',
    art: art('audio-tours/art/shattrath-city.webp', 'Shattrath City and its faction terraces'),
    quickStart: [
      'On Anniversary after the Zul’Aman update, the five faction Heroic keys can be purchased at Honored.',
      'Check your current rank and intended reward before choosing a dungeon farm.',
      'Visit the correct faction quartermaster to buy the key. Reputation alone does not unlock the dungeon.',
    ],
    sections: [
      {
        heading: 'All five keys and where to build standing',
        table: {
          caption: 'Heroic key purchases and reputation routes',
          columns: ['Cluster', 'Faction', 'Heroic key', 'Reliable route'],
          rows: keyRows,
        },
        paragraphs: [
          'Look for Logistics Officer Ulrike at Honor Hold or Quartermaster Urgronn at Thrallmar, Fedryen Swiftspear at Cenarion Refuge, Nakodu in Lower City, Almaador at the Terrace of Light, and Alurmi in the Caverns of Time. Check their Heroic key and account-pouch stock for your character.',
        ],
        links: [hellfire, zangarmarsh, shattrath, ['Caverns of Time map', '/burning-crusade/kalimdor/caverns-of-time/']],
      },
      {
        heading: 'Avoid grinding past your first reward',
        steps: [
          'Open the Reputation pane, choose one faction and check the rank needed by your intended vendor item or key. If you already have it, visit the vendor before starting another run.',
          'For early ranks, finish the faction’s local quests or run an appropriate leveling dungeon. Low-level wings and some repeatable turn-ins stop granting standing as your rank rises.',
          'Check after each run. If the standing stopped moving, switch to a high-level wing or uncompleted quests. In Hellfire try Shattered Halls; in Zangarmarsh try Steamvault; for Lower City try Shadow Labyrinth.',
          'For alts, check the account-bound key pouch at the main character’s vendor. The receiving character may still need Friendly. Buying a key on your main does not place it in every alt’s bags.',
        ],
        links: [guide('Choose a dungeon by level and cluster', 'dungeons'), guide('Fix a locked entrance', 'attunements')],
      },
      {
        heading: 'Aldor versus Scryers',
        table: {
          caption: 'Shattrath allegiance and first turn-ins',
          columns: ['Allegiance', 'Early hand-ins', 'Later hand-ins and reward checks'],
          rows: [
            ['Aldor', 'Marks of Kil’jaeden to Adyen the Lightwarden.', 'Marks of Sargeras and Fel Armaments. Compare your shoulder inscription and any recipes at Aldor Rise.'],
            ['Scryers', 'Firewing Signets to Magistrix Fyalenn.', 'Sunfury Signets and Arcane Tomes. Compare your shoulder inscription, recipes and the spell-hit Scryer’s Bloodgem.'],
          ],
        },
        paragraphs: [
          'Use early marks or signets while the quest accepts them. Save later turn-ins for higher ranks or buying the inscription token. Some turn-ins also give early Sha’tar reputation, but the rewards are separate: the Warpforged Key still comes from The Sha’tar.',
          'If only one side has the recipe or pre-raid item you will actually use, let that decide. If the difference is small, choose the side that fits your play and affordable materials. Changing sides costs more turn-ins, so check the intended reward before accepting allegiance.',
        ],
        links: [guide('Complete the City of Light introduction', 'quests'), ['Learn about the Aldor', '/guides/field-guide/factions/aldor/']],
      },
      {
        heading: 'Beyond Heroic keys',
        bullets: [
          'For Violet Eye rings, run Karazhan and choose the ring for your main role at Friendly from Archmage Leryda. Return at later ranks to upgrade it.',
          'For Cenarion War Hippogryph, Sha’tari Skyguard mounts or Netherwing drakes, pick one mount goal at a time. Each faction has a different starting point and its own riding requirement.',
          'For Sunwell phase preparation, finish existing reputation goals first. Shattered Sun Offensive dailies and island services start with the final phase and progress with your realm.',
        ],
        links: [guide('Find the Violet Eye ring vendor', 'karazhan'), guide('Choose a flying mount and faction route', 'flying'), isle],
      },
    ],
    related: ['dungeons', 'attunements', 'professions', 'quests'],
  },
  {
    slug: 'flying',
    title: 'Burning Crusade Classic Flying and Mounts',
    summary: 'Find your faction’s Shadowmoon Valley riding trainer, budget for basic or epic flying, and unlock Outland’s mount reputations.',
    updated: '2026-12-12',
    art: art('item-art-ashes-of-alar.webp', 'Ashes of Al’ar, a flying mount from The Eye', 'WoWCosmos Original Art'),
    quickStart: [
      'At level 70, bring 900 gold for Expert Riding and a basic mount. Learn Journeyman Riding first if you still need it.',
      'Go to Wildhammer Stronghold as Alliance or Shadowmoon Village as Horde. Buy the mount from the vendor near the trainer.',
      'Use basic flight for Outland travel and dungeon access. Save the epic upgrade for repeated gathering or a mount goal that needs Artisan Riding.',
    ],
    sections: [
      {
        heading: 'Buy the right riding skill',
        table: {
          caption: 'Base prices in Outland at level 70',
          columns: ['Skill', 'Flight speed', 'Training', 'Standard mount', 'Initial expense'],
          rows: [
            ['Expert Riding (225)', '60% increase', '800 gold', '100 gold', '900 gold after learning Journeyman'],
            ['Artisan Riding (300)', '280% increase', '5,000 gold', '200 gold', '5,200 gold after learning Expert'],
          ],
        },
        paragraphs: [
          'Pay for the skill before buying a mount. You can upgrade the skill later, and regular group content is accessible with Expert Riding. The two tiers together cost 6,100 gold if you purchase both standard mounts. Keep your faster ground mount on the action bar for routes that leave Outland.',
        ],
      },
      {
        heading: 'Find the trainer and vendor',
        table: {
          caption: 'Shadowmoon Valley riding stops',
          columns: ['Faction', 'Town', 'Trainer', 'Mount vendor'],
          rows: [
            ['Alliance', 'Wildhammer Stronghold', 'Ilsa Blusterbrew near 37, 56', 'Brunn Flamebeard nearby'],
            ['Horde', 'Shadowmoon Village', 'Olrokk near 29, 29', 'Dama Wildmane nearby'],
          ],
        },
        steps: [
          'Start from Shattrath and take your faction’s flight path into Shadowmoon Valley if learned. Otherwise ride east through Terokkar Forest into Shadowmoon Valley, and learn the flight path when you reach your town.',
          'Open the training list and check the prerequisites. Buy a gryphon as Alliance or a wind rider as Horde and learn the mount. Put it on a bar before leaving town.',
          'Try your first flight from open ground. In Netherstorm, learn Area 52’s flight path and fly to the actual wing your group selected. The Mechanar, The Botanica, and The Arcatraz have separate entrances near Tempest Keep.',
        ],
        links: [shattrath, shadowmoon, netherstorm, guide('Find the Tempest Keep dungeon entrances', 'dungeons')],
      },
      {
        heading: 'Flight Form for Druids',
        paragraphs: [
          'At level 68 with Journeyman Riding, Druids can train Flight Form at a class trainer. It grants Expert Riding. At level 70, train Artisan Riding and take the Morthis Whisperwing quest from a Druid trainer. Continue the chain at Cenarion Refuge in Zangarmarsh and get your Heroic key for the final summons and Anzu fight in Sethekk Halls.',
          'Flight Form is useful for moving between gathering nodes. If you swap to a mount for travel outside Outland, keep both actions on the bar so you can switch quickly.',
        ],
        links: [instance('Sethekk Halls dungeon map', 'sethekk-halls'), guide('Check Heroic key requirements', 'attunements')],
      },
      {
        heading: 'Choose a mount and reputation route',
        table: {
          caption: 'Three repeatable flying mount goals',
          columns: ['Mount', 'Start here', 'How to finish'],
          rows: [
            ['Cenarion War Hippogryph', 'Start at Cenarion Refuge in Zangarmarsh and finish the faction’s quests. Run The Steamvault for standing.', 'At Exalted and Artisan Riding, buy it from Fedryen Swiftspear.'],
            ['Riding Nether Ray', 'Find Yuula near the Shattrath flight master. Finish Threat from Above and follow To Skettis! to Blackwind Landing.', 'Earn Exalted with the Sha’tari Skyguard through the Skettis quests and dailies. Buy a ray from Grella with Artisan Riding.'],
            ['Netherwing Drake', 'At level 70 with basic flight, find Mordenai around 60, 59 in the Netherwing Fields. Follow Kindness through Ally of the Netherwing.', 'Learn Artisan Riding to start work on Netherwing Ledge. Do the daily quests and turn in Netherwing Eggs toward Exalted, then follow the reward chain to choose your first drake.'],
          ],
        },
        paragraphs: [
          'For repeatable progress, pick one vendor target and combine its dailies with the other errands you already do nearby. If you want a raid drop instead, Kael’thas in The Eye can drop Ashes of Al’ar. Treat it as a separate weekly goal and agree on mount loot before pulling.',
        ],
        links: [zangarmarsh, zone('Terokkar Forest and Skettis map', 'terokkar-forest'), shadowmoon, instance('The Eye raid map', 'the-eye'), guide('Plan reputation dungeons and turn-ins', 'reputation')],
      },
    ],
    related: ['leveling', 'quests', 'reputation', 'dungeons'],
  },
  {
    slug: 'karazhan',
    title: 'Karazhan Raid Guide for Burning Crusade Classic',
    summary: 'Find Karazhan in Deadwind Pass, lead a 10-player clear from Attumen to Prince, and unlock the optional Nightbane encounter.',
    updated: '2026-12-12',
    art: art('audio-tours/titles/raid-karazhan.webp', 'The tower of Karazhan in Deadwind Pass', 'WoWCosmos Original Art'),
    quickStart: [
      'Meet at Karazhan’s front gate in southern Deadwind Pass. Arrange for one player with the Master’s Key to open it.',
      'Start a learning run with two tanks, three healers and five damage dealers. Name a dispeller, an interrupt rotation and undead crowd-control players.',
      'Tell the raid whether the goal is Prince, a full clear, or Nightbane. If anyone needs Medivh’s Journal, get them onto that step before killing Shade of Aran.',
    ],
    sections: [
      {
        heading: 'Get inside and choose a clear route',
        paragraphs: [
          'Karazhan is a weekly 10-player raid at the south end of Deadwind Pass. Ride south from the main road and gather outside the tower. The Anniversary entry rules have relaxed since launch. Still plan for the physical gate by asking your key holder to arrive first.',
          'For a first full run, start with Attumen in the stables, then go through Moroes’s banquet hall to Maiden and the Opera. Use the stairs past Opera to reach Curator and the upper floors. Visit Illhoof and Shade of Aran around the library, then Netherspite, Chess and Prince. Fit Nightbane in at the Master’s Terrace if the raid can summon him.',
          'For a shorter Prince run, ask before skipping optional wings. A player targeting Attumen’s mount, Illhoof’s loot or the Violet Eye quest chain may need a different route. After Opera, use the unlocked side entrance for returns when available.',
        ],
        links: [karazhan, ['Deadwind Pass map', '/classic/eastern-kingdoms/deadwind-pass/'], guide('Get your own Master’s Key', 'attunements')],
      },
      {
        heading: 'Stables, banquet hall and Opera',
        table: {
          caption: 'First floor and Opera assignments',
          columns: ['Encounter', 'Assign before pull', 'Call during the fight'],
          rows: [
            ['Attumen and Midnight', 'Clear the stables so loose horses cannot join. Assign one tank to Midnight and the other to pick up Attumen.', 'Remove Attumen’s curse if available and give the tank time to pick up mounted Attumen after the merge.'],
            ['Moroes', 'Mark his guests. Shackle or trap dangerous adds and designate who keeps each control effect active.', 'Keep both tanks near Moroes, watch Gouge, and assign heals or immunities for Garrote targets as bleeds accumulate.'],
            ['Maiden of Virtue', 'Spread healers and ranged. Assign someone to dispel Holy Fire promptly.', 'Plan for Repentance. A Paladin can use Blessing of Sacrifice or a healer can briefly enter Holy Ground to break the incapacitate at the right moment.'],
            ['Opera Event', 'Identify the play before starting and repeat the relevant jobs on voice.', 'For Little Red Riding Hood, kite the wolf as Red. For Romulo and Julianne, interrupt her heals and finish both together in the final act. For Oz, use Fire on Strawman, fear Roar, and avoid the Crone’s tornado.'],
          ],
        },
      },
      {
        heading: 'Upper tower, Chess and Prince',
        table: {
          caption: 'Callouts for the upper-floors route',
          columns: ['Encounter', 'First priority', 'What to change after a wipe'],
          rows: [
            ['Curator', 'Switch to every Astral Flare. Spend damage cooldowns on Curator during Evocation.', 'Spread the ranged group and check who stayed on Curator while a Flare was alive.'],
            ['Terestian Illhoof', 'Burn Demon Chains immediately and keep the imps under control.', 'Assign a backup to call chains and have the raid switch together rather than waiting for the chained player to call.'],
            ['Shade of Aran', 'Interrupt Fireball and Frostbolt. Freeze in place during Flame Wreath, and run out from the center when he pulls everyone in for Arcane Explosion.', 'Make one player call interrupts and another call Flame Wreath. Save control for the water elementals.'],
            ['Netherspite', 'Assign a tank for red, healers for green and damage dealers for blue. Rotate so the same player does not try to take a beam while exhausted.', 'Put the backup at the edge of each beam and have players call their swap out loud. Get out of breath during the banish phase.'],
            ['Chess Event', 'Spread control across useful pieces. Move a pawn to open lanes and keep a healer piece available for the king.', 'Move the king off the cheating fire and focus enemy pieces that threaten him. Reassign idle players to pieces with clear jobs.'],
            ['Prince Malchezaar', 'Choose a clear retreat lane and move around infernals. Players hit by Enfeeble should retreat before Shadow Nova.', 'Leave room to reposition as infernals land. Plan tank cooldowns around phase two, his hardest melee phase.'],
          ],
        },
        art: art('audio-tours/art/raid-karazhan-chess.webp', 'The Chess Event in Gamesman’s Hall'),
        links: [karazhan, ['Karazhan audio tour', '/tours/raid-karazhan/']],
      },
      {
        heading: 'Summon Nightbane and upgrade your ring',
        steps: [
          'Reach Honored with the Violet Eye and accept Medivh’s Journal from Archmage Alturus outside. Inside, speak to Wravien, then Gradav and Kamsis in the library.',
          'Kill Shade of Aran on the quest step and loot the journal. Read it at the Master’s Terrace, then collect the Charred Bone Fragment south of Karazhan for Alturus.',
          'Take the fragment to Kalynna Lathred in Area 52. Collect the Tome of Dusk from Grand Warlock Nethekurse in Heroic Shattered Halls and the Book of Forgotten Names from Darkweaver Syth in Heroic Sethekk Halls.',
          'Return to the Master’s Terrace and use the Blackened Urn. Tank Nightbane facing away in the ground phase. In the air phase, move out of Rain of Bones and let the off-tank collect the skeletons. Be ready for fear after landing.',
        ],
        paragraphs: [
          'Visit Archmage Leryda outside the raid at Friendly to choose a Violet Eye ring for your role and return as your standing improves. Check your Badge of Justice balance in Shattrath before buying an upgrade you might replace on your next clear.',
        ],
        links: [netherstorm, instance('Shattered Halls dungeon map', 'the-shattered-halls'), instance('Sethekk Halls dungeon map', 'sethekk-halls'), guide('Choose a Badge of Justice upgrade', 'gearing')],
      },
    ],
    related: ['attunements', 'reputation', 'gearing', 'raids', 'zulaman'],
  },
  {
    slug: 'zulaman',
    title: 'Zul’Aman Raid and Amani War Bear Guide',
    summary: 'Reach Zul’Aman in the Ghostlands, assign jobs for all six bosses, and plan a timed hostage run for the Amani War Bear.',
    updated: '2026-12-12',
    art: art('audio-tours/titles/raid-zulaman.webp', 'The Amani stronghold in the Ghostlands', 'WoWCosmos Original Art'),
    quickStart: [
      'Build a level 70 raid of ten. Meet in the southeastern Ghostlands at the Zul’Aman entrance. There is no attunement.',
      'Agree on regular clear or timed rescue before anyone rings the gong. For a first clear, bring two tanks and enough healing to handle Halazzi and Malacrass.',
      'For a bear attempt, assign the route caller, dispellers, interrupt rotation, hatcher target and hostage interactions before starting.',
    ],
    sections: [
      {
        heading: 'Meet at Hatchet Hills',
        paragraphs: [
          'Zul’Aman is a six-boss, ten-player raid with a three-day lockout. Horde can travel through Silvermoon and fly to the nearest known route in the Ghostlands. Alliance can ride into the Ghostlands from the Eastern Plaguelands. Follow roads to Hatchet Hills and meet at the stone or outside the instance. Stay together if part of the group is unfamiliar with the approach.',
          'Speak to Budd Nedreck at Hatchet Hills before entering if you want his quest rewards. Promises, Promises sends you after his map on Nalorakk’s terrace. Loot it when your raid passes through if doing so fits the plan. Get repairs and consumables sorted before the gate opens.',
        ],
        links: [['Ghostlands map', '/burning-crusade/eastern-kingdoms/ghostlands/'], zulaman, guide('Check raid access and Heroic keys', 'attunements')],
      },
      {
        heading: 'Route the four timed rescues',
        table: {
          caption: 'An example Amani War Bear route',
          columns: ['Leg', 'Timer', 'Where to save time'],
          rows: [
            ['Gong and Akil’zon', 'Initial 20 minutes, then +10 when Akil’zon dies', 'Move the Eagle gauntlet as a group. Keep forward pressure so fresh enemies do not repeatedly join from behind.'],
            ['Nalorakk', '+15 minutes on kill', 'Mark the next group while leaving the last pull. Have both tanks ready for the two forms before the boss.'],
            ['Jan’alai', 'No extension', 'Balance the egg hatches with raid damage. Kill the assigned hatcher quickly so both sides do not open at once.'],
            ['Halazzi', 'No extension', 'Avoid optional detours when the group knows the path. Use remaining major cooldowns if they secure the fourth kill.'],
          ],
        },
        paragraphs: [
          'The gong starts the clock. You can begin with Nalorakk or Akil’zon depending on which wing your team handles better. Both early extensions together give up to 45 minutes from the gong. The fourth boss has to die before the countdown ends. Reaching it or pulling it in time is insufficient.',
          'Rescue each hostage after the corresponding kill. Have one player ensure the interaction happens and decide who gets first bear priority before the run. If the countdown expires, finish the normal clear for boss loot and badges, then review which pull or break cost the most time before the next lockout.',
        ],
        links: [zulaman, guide('Build a pre-raid upgrade list', 'gearing')],
      },
      {
        heading: 'Boss assignments for the four Loa',
        table: {
          caption: 'First four bosses in the timed window',
          columns: ['Boss', 'Tank and healer jobs', 'Raid call'],
          rows: [
            ['Akil’zon', 'Coordinate recovery from Static Disruption while the raid is spread. Move with the raid when Electrical Storm starts.', 'Spread out between casts. When someone rises in Electrical Storm, stack directly under that player until the storm ends.'],
            ['Nalorakk', 'Keep both tanks in front to share Brutal Swipe in troll form. The tank without Mangle taunts the bear form. Then swap back.', 'Heal both tanks before Swipe and apply heals before the bear form’s silence. Everyone else stays behind or spread in range.'],
            ['Jan’alai', 'The off-tank catches hatching dragonhawks at the bridge. Keep the raid clear of the boss’s breath line and fire bombs.', 'Kill one hatcher, let the other open eggs in controlled waves, and stop it before the raid falls behind. Clear the remaining eggs before pushing too far.'],
            ['Halazzi', 'Stack the two tanks for Saber Lash. Assign one to catch the Spirit of the Lynx after the split.', 'Swap to Corrupted Lightning Totems as they appear and dispel Flame Shock. Return to Halazzi when he and the Spirit of the Lynx merge.'],
          ],
        },
      },
      {
        heading: 'Finish Malacrass and Zul’jin',
        table: {
          caption: 'The last two bosses after the timed wings',
          columns: ['Encounter or phase', 'Call before it happens', 'If the raid is struggling'],
          rows: [
            ['Hex Lord Malacrass', 'Mark the four adds for kill order or control. Top the raid before Spirit Bolts and name someone to call the abilities gained through Siphon Soul.', 'Interrupt dangerous copied spells, step out of ground effects and assign cooldowns to later Spirit Bolts.'],
            ['Zul’jin, troll', 'Get melee out of Whirlwind and heal Grievous Throw targets to full to clear the bleed.', 'Assign one healer to finish the throw target rather than spreading heals across the raid.'],
            ['Zul’jin, bear and eagle', 'Dispel Creeping Paralysis in bear form. In eagle form, avoid tornadoes and limit unnecessary casts that trigger damage.', 'Use available instant recovery tools on players moving around tornadoes and pause low-value casts.'],
            ['Zul’jin, lynx and dragonhawk', 'Focus recovery on the Claw Rage target in lynx form and heal through Lynx Rush. Move out of pillars of fire in dragonhawk form.', 'Save externals for Claw Rage and spread around the platform so fire does not cut off a large part of the raid at once.'],
          ],
        },
        paragraphs: [
          'The hostage timer ends with the first four bosses. Take a short break to reset assignments before Malacrass if needed. Once Zul’jin falls, check badges and quest turn-ins before leaving the instance.',
        ],
        links: [zulaman, ['Zul’Aman audio tour', '/tours/raid-zulaman/'], guide('Compare the ten-player and 25-player raid options', 'raids')],
      },
    ],
    related: ['raids', 'gearing', 'karazhan', 'attunements'],
  },
];
