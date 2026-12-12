const checked = '2026-12-12';

function foreverGuide(label, slug) {
  return [label, `/guides/forever/${slug}/`];
}

function eastern(label, slug) {
  return [label, `/forever/eastern-kingdoms/${slug ? slug + "/" : ""}`];
}

function kalimdor(label, slug) {
  return [label, `/forever/kalimdor/${slug ? slug + "/" : ""}`];
}

const zephras = ['Zephras Isle map', '/forever/zephras-isle/'];
const azeroth = ['Forever world map', '/forever/'];
const items = ['Browse the WoWCosmos item catalogue', '/items/'];
const hyjal = kalimdor('Mount Hyjal map', 'mount-hyjal');
const dustwallow = kalimdor('Dustwallow Marsh map', 'dustwallow-marsh');
const stranglethorn = eastern('Stranglethorn Vale map', 'stranglethorn-vale');
const burningSteppes = eastern('Burning Steppes map', 'burning-steppes');

export const foreverGuides = [
  {
    slug: 'overview',
    title: 'Getting started in WoW Forever',
    summary: 'Install the right client, choose a ruleset and faction with friends, and set up your first night of questing.',
    updated: checked,
    art: { src: '/src/home-card-forever.webp', caption: 'Azeroth in World of Warcraft: Forever' },
    quickStart: [
      'Choose World of Warcraft: Forever in the Battle.net game version menu.',
      'Match your friends’ game region, ruleset and faction before choosing a race.',
      'Bind your Hearthstone and unlock your first flight point before leaving the starting area.',
    ],
    sections: [
      {
        heading: 'Install the Forever client',
        paragraphs: [
          'An active WoW subscription or game time includes Forever. On the World of Warcraft page in the Battle.net desktop app, choose World of Warcraft: Forever from Game Version, then install and launch it. The main Retail client and Classic clients have separate entries in the same menu.',
          'If you have more than one WoW license, select the one with active game time. Use that same license to check an optional Skyborne unlock. If you only see your Retail characters, back out and check Game Version first.',
        ],
        links: [foreverGuide('Check Skyborne access and faction options', 'skyborne'), ['WoW access and edition FAQ', '/faq/']],
      },
      {
        heading: 'Choose a ruleset with your friends',
        paragraphs: [
          'Forever uses rulesets in place of a conventional realm list. Players on different rulesets cannot group or join the same guild. Check faction too. An Alliance character and a Horde character cannot join the same party for a regular dungeon.',
        ],
        table: {
          caption: 'Forever rulesets available at launch',
          columns: ['Ruleset', 'When to pick it'],
          rows: [
            ['Normal', 'You want to quest with fewer unplanned fights against other players. You can still enter battlegrounds.'],
            ['PvP', 'You want fighting players in contested areas to be part of travelling and questing.'],
            ['Roleplay', 'You want a community centred on playing a character, with Normal-style world PvP.'],
            ['Roleplay PvP', 'You want a roleplaying community and PvP-style world rules.'],
          ],
        },
        links: [foreverGuide('Compare world PvP and battlegrounds', 'pvp'), foreverGuide('Pick a class for the role you want', 'classes')],
      },
      {
        heading: 'Make the map and interface work for you',
        paragraphs: [
          'The first login offers Classic and Enhanced interface presets. Choose Enhanced to see quest objective areas on the map and use a combined bag view. You can adjust those features individually in Options later.',
          'Keep a main attack, a defensive ability and a way to interrupt or escape within easy reach. Start by fighting single enemies near your quest hub. When a quest sends you into a cave or tower, leave enough health and mana to fight your way out as enemies respawn.',
        ],
        links: [azeroth, foreverGuide('Find the right continent and travel route', 'world-map')],
      },
      {
        heading: 'Finish your first circuit',
        steps: [
          'Gather quests from your starting settlement and complete objectives in the same direction together.',
          'At the inn, ask the innkeeper to bind your Hearthstone. Speak to the flight master even if you have nowhere to fly yet.',
          'Visit a class trainer, repair and sell grey items. Save enough money to buy the spells you use often.',
          'Train a gathering profession if you want to earn gold along the route. Learn Cooking if you want to set up a campsite during a break.',
        ],
        links: [foreverGuide('Plan your route from level 1 to 60', 'leveling'), foreverGuide('Learn professions and set your first camp', 'professions')],
      },
    ],
    related: ['classes', 'leveling', 'systems'],
  },
  {
    slug: 'classes',
    title: 'WoW Forever class choice by role and playstyle',
    summary: 'Compare all nine classes by role, solo play and group utility, then try a class before committing to it.',
    updated: checked,
    art: { src: '/src/audio-tours/art/thrall-shaman.webp', caption: 'Thrall, an Orc shaman', credit: 'Blizzard Entertainment' },
    quickStart: [
      'Choose whether you want to tank, heal, deal damage or switch between roles.',
      'Check class availability on the race you will play. Forever has new combinations.',
      'Try the class mechanic that drew you in before deciding whether to reroll.',
    ],
    sections: [
      {
        heading: 'Pick by the job you want in a group',
        table: {
          caption: 'Class roles and what to try first',
          columns: ['Class', 'Roles', 'Try this during leveling'],
          rows: [
            ['Druid', 'Tank, healer, melee or ranged damage', 'Try Bear Form for taking hits, Cat Form for melee, or healing a group while managing mana.'],
            ['Hunter', 'Ranged damage', 'At level 10, take the pet training quest. Practice sending the pet in first and recalling it before it pulls another pack.'],
            ['Mage', 'Ranged damage', 'Slow an enemy before casting. In a group, ask which enemy to Polymorph and keep damage away from it.'],
            ['Paladin', 'Tank, healer, melee damage', 'Try keeping a blessing active on your group and saving a defensive spell for someone who takes unexpected damage.'],
            ['Priest', 'Healer or ranged damage', 'Compare direct healing with shielding. Practice recovering between pulls before tackling longer fights.'],
            ['Rogue', 'Melee damage', 'Pick an opener from Stealth. In groups, save Kick for the cast your party needs stopped.'],
            ['Shaman', 'Healer, melee or ranged damage', 'Try choosing a totem for the pull and watch how far allies move from it.'],
            ['Warlock', 'Ranged damage', 'Practice letting a demon take the first hits, then add damage over time once it holds the enemy.'],
            ['Warrior', 'Tank or melee damage', 'Keep a competitive weapon while leveling. To try tanking, bring a shield as well as your usual weapon.'],
          ],
        },
      },
      {
        heading: 'Check the race and faction combinations',
        paragraphs: [
          'Forever adds race and class combinations that old Vanilla charts omit. For example, Alliance options include Human Hunter, Gnome Priest and Dwarf Shaman. Horde options include Orc Mage, Troll Warlock and Forsaken Paladin.',
          'Use the class chooser on this page or check the Forever character creation screen for the race you want. Alliance High Order Skyborne can be Mages, while Horde Windshaper Skyborne can be Shamans. Both have Druid, Hunter, Rogue and Warrior.',
        ],
        links: [foreverGuide('Compare the two Skyborne factions', 'skyborne')],
      },
      {
        heading: 'Run a short practice session',
        steps: [
          'Fight three single enemies of similar level. See how often you need food, drinks or a long cooldown before you can pull again.',
          'Try a two-enemy pull near a retreat path. Use a slow, crowd control, a pet or a defensive to manage it.',
          'Queue up a small dungeon with friends or find a group willing to teach. Tank one marked pull, heal one longer pull, or take responsibility for an interrupt.',
        ],
        paragraphs: [
          'If you enjoy solo play but want to heal or tank later, learn the gear and spells for that role before the first dungeon. Keep a separate shield or healing pieces in your bags as appropriate. A class that can fill multiple roles still needs the relevant talents, abilities and equipment.',
        ],
        links: [foreverGuide('Find a dungeon at your level', 'dungeons'), foreverGuide('Gear the role you want at 60', 'gearing')],
      },
      {
        heading: 'Know when a different spec will help',
        bullets: [
          'If solo enemies take too long to die, check your weapon and spell ranks before changing talents.',
          'If the group repeatedly misses interrupts or dispels, take responsibility for one job you can cover before chasing more damage.',
          'If you want to test a different class, reaching level 25 on another class can also progress your Legacy challenges.',
        ],
        links: [foreverGuide('See which class milestones earn Legacy Points', 'systems')],
      },
    ],
    related: ['overview', 'skyborne', 'dungeons'],
  },
  {
    slug: 'professions',
    title: 'WoW Forever professions, camping and camp buffs',
    summary: 'Choose two professions, learn camp features and pick buffs for your group so materials and downtime go further.',
    updated: checked,
    art: { src: '/src/adventure-eastern-kingdoms.webp', caption: 'The Eastern Kingdoms, where you can gather materials along your quest route' },
    quickStart: [
      'Choose two primary professions. Cooking, Fishing and First Aid are separate.',
      'Learn Basic Campfire through Cooking and look for your first features at profession skill 20.',
      'Sit or craft at the camp for a minute, and pick features that complement your party buffs.',
    ],
    sections: [
      {
        heading: 'Pair professions around what you will use',
        table: {
          caption: 'Profession pairs for leveling and group play',
          columns: ['Pair', 'What it does', 'Budget tip'],
          rows: [
            ['Herbalism + Alchemy', 'Gather herbs for potions, elixirs and an early mana camp feature.', 'Reserve a small potion supply before selling your herbs.'],
            ['Mining + Engineering', 'Mine your own ore for utility items and gadgets.', 'Check whether the item requires Engineering on the character who will use it.'],
            ['Mining + Blacksmithing', 'Use your ore for weapon or armour recipes and a Strength camp feature.', 'Compare the completed gear price with the cost of the bars before buying materials.'],
            ['Skinning + Leatherworking', 'Skin enemies you kill while leveling and make leather items or camp tents.', 'Bank useful leather from your usual quest circuit and train between routes.'],
            ['Tailoring + Enchanting', 'Turn cloth into equipment and bags, then disenchant suitable spare items.', 'Set aside the cloth you need for First Aid and compare a vendor sale with the enchanting material value.'],
            ['Two gathering professions', 'Sell materials for riding, training or bought gear.', 'Pick routes with nodes or skinnable enemies you already fight.'],
          ],
        },
        paragraphs: [
          'A capital city guard can point you toward a trainer. Professions open with K. Before buying materials in bulk, check your next rank and which recipes will still award skill. Unlearning a primary profession gives up its progress, so decide whether the replacement pays off first.',
        ],
        links: [eastern('Find trainers in Ironforge', 'dun-morogh/ironforge'), kalimdor('Find trainers in Orgrimmar', 'durotar/orgrimmar')],
      },
      {
        heading: 'Set up a useful campfire',
        steps: [
          'Learn Cooking and pick up Basic Campfire. Pick a safe outdoor spot away from patrols and enemy players.',
          'Place the fire. A Basic Campfire supports three features, one per contributor, so agree who is placing each item.',
          'Sit or craft near the fire for at least one minute to gain the available benefits. Check your buff bar before moving on.',
          'Look in starter quests or at profession trainers for features around profession skill 20. Higher-skill features can come from dungeon and raid drops.',
        ],
        paragraphs: [
          'Camp features share a one-hour placement cooldown. Higher Cooking campfires can hold more features. Check the tooltip before spending a cooldown on a buff your party already covers.',
        ],
      },
      {
        heading: 'Choose buffs your party will actually gain',
        table: {
          caption: 'Early camp features and overlapping class buffs',
          columns: ['Feature', 'Good for', 'Check for overlap'],
          rows: [
            ['First Aid Kit', 'Stamina before dangerous quest pulls', 'Power Word: Fortitude'],
            ['Mana Well', 'Mana regeneration for a party taking frequent breaks', 'Blessing of Wisdom'],
            ['Sharpening Wheel', 'Strength for a melee-heavy party', 'Strength of Earth Totem'],
            ['Incense Candle', 'Intellect for a caster-heavy party', 'Arcane Intellect'],
            ['Enchanted Lute', 'Armour, stats and resistances', 'Mark of the Wild'],
            ['Camp Tent', 'A small amount of rested XP when your pool is low', 'No benefit if your rested XP already exceeds its ceiling'],
            ['Faction Banner', 'Spirit for allies of your faction', 'Divine Spirit'],
          ],
        },
        links: [foreverGuide('Find Legacy perks for camping and crafting', 'systems')],
      },
      {
        heading: 'Use profession reputation before paying for recipes',
        paragraphs: [
          'Visit the Azeroth Commerce Authority representative when you find Waylaid Supplies or want a recipe from their progression track. Check the reward and any skill or standing requirement before filling a crate or spending gold on a craft.',
          'At higher skill, ask which recipes your guild needs before investing in a reputation grind. For gear, compare the market price with the next dungeon or reputation upgrade you can realistically earn.',
        ],
        links: [items, foreverGuide('Pick a fresh-60 upgrade route', 'gearing')],
      },
    ],
    related: ['systems', 'leveling', 'dungeons', 'gearing'],
  },
  {
    slug: 'dungeons',
    title: 'WoW Forever dungeons by level and entrance',
    summary: 'Find all nine new five-player dungeons, see where to meet and unlock Dalaran, and plan a dungeon circuit for your group.',
    updated: checked,
    art: { src: '/src/audio-tours/art/dalaran.webp', caption: 'Dalaran, home to an attunement-gated dungeon in Forever', credit: 'Blizzard Entertainment' },
    quickStart: [
      'Choose a dungeon by its suggested range, your party’s lowest level and your route.',
      'Collect quests and confirm entrance access before your party travels.',
      'For Legacy credit, check which final bosses your account still needs.',
    ],
    sections: [
      {
        heading: 'Levels 13–33',
        table: {
          caption: 'Early Forever dungeon entrances and access',
          columns: ['Dungeon', 'Suggested level', 'Where to meet'],
          rows: [
            ['Hall of Thanes', '13–18', 'Ironforge. Horde groups should scout a route and regroup outside the city before entering.'],
            ['Ruins of Lordaeron', '15–20', 'The ruined city in Tirisfal Glades above the Undercity. Alliance groups should agree on an approach through Horde territory.'],
            ['Excavation Site', '24–29', 'The Wetlands, near Thelgen Rock and Dun Algaz, above Whelgar’s Excavation.'],
            ['City of Dalaran', '28–33', 'The Alterac Mountains. Meet at the sewers after each player has completed the faction attunement.'],
          ],
        },
        links: [eastern('Ironforge map', 'dun-morogh/ironforge'), eastern('Tirisfal Glades map', 'tirisfal-glades'), eastern('Wetlands map', 'wetlands'), eastern('Alterac Mountains map', 'alterac-mountains')],
      },
      {
        heading: 'Levels 35–60',
        table: {
          caption: 'Late Forever dungeon entrances and access',
          columns: ['Dungeon', 'Suggested level', 'Where to meet'],
          rows: [
            ['The Drowned City', '35–40', 'Swim west of Grom’gol in Stranglethorn Vale. Regroup on the surface before the final dive.'],
            ['Krol’dok Stronghold', '40–45', 'The Riverglades. Set a meeting point outside the fortress rather than sending players into the workshops alone.'],
            ['Alcaz Prison', '48–53', 'Alcaz Island off Dustwallow Marsh. Plan the crossing before leaving the mainland.'],
            ['Blackmaw Hold', '55–60', 'Azshara. Agree on which bosses to clear and whether the group is looking for the raid connection.'],
            ['Shaper’s Terrace', '58–60', 'Northern Un’Goro Crater. Collect power crystals during the approach if you want to use the consoles inside.'],
          ],
        },
        links: [stranglethorn, eastern('Riverglades map', 'riverglades'), dustwallow, kalimdor('Azshara map', 'azshara'), kalimdor('Un’Goro Crater map', 'ungoro-crater')],
      },
      {
        heading: 'Get through the City of Dalaran entrance',
        steps: [
          'Alliance players start An Alarming Request with Emissary Jacques in Southshore. Horde players speak to Magus Wordeen Voidglare in Tarren Mill for Key to the City and Prison Break-In.',
          'Finish your faction’s attunement before travelling to the Alterac sewers. Check each party member’s quest log if anyone cannot enter.',
          'Finish the quests you came with before leaving. If you are chasing dungeon completion for Legacy, confirm which final boss the challenge lists.',
        ],
        links: [eastern('Southshore and Tarren Mill in Hillsbrad', 'hillsbrad-foothills'), eastern('Dalaran approach in Alterac', 'alterac-mountains')],
      },
      {
        heading: 'Prepare for a five-player run',
        steps: [
          'Recruit one tank, one healer and three damage dealers on the same ruleset and faction. Set a time limit and say whether you intend a full clear.',
          'Pick up dungeon quests and ask who can open any locked door on your planned route. For underwater or enemy-faction entrances, regroup before the risky stretch.',
          'Let the tank start combat, mark one kill target and set one interrupt order. If the healer finishes each pull low on mana, slow down and mark a crowd-control target.',
          'For leveling, alternate questing with runs where you can gain experience and finish quests together. An overleveled carry can remove enemy XP, even if the party can finish the dungeon.',
        ],
        links: [foreverGuide('Build a leveling circuit around each dungeon', 'leveling'), foreverGuide('Choose level-60 dungeons for upgrades', 'gearing')],
      },
    ],
    related: ['leveling', 'gearing', 'raids', 'world-map'],
  },
  {
    slug: 'systems',
    title: 'WoW Forever Legacy Points, perks and rewards',
    summary: 'Unlock Legacy, choose challenges that fit your play, and spend up to your character’s perk allowance on useful bonuses.',
    updated: checked,
    art: { src: '/src/social-azeroth-forever.webp', caption: 'The world of Azeroth in Forever' },
    quickStart: [
      'Reach level 25 or train a qualifying crafting profession to 150 for a straightforward first point.',
      'Press Y to see challenges, perk trees and the account reward track.',
      'Assign perks on each character around how that character spends its time.',
    ],
    sections: [
      {
        heading: 'Earn your first Legacy Point',
        paragraphs: [
          'The Legacy panel opens the first time you earn a point. Reaching level 25 on a class is the easiest milestone to plan. Reaching 150 skill in a primary crafting profession or completing the world exploration challenge can unlock it too. Use Y or the shield icon to open the panel once available.',
          'Pick a challenge that overlaps with what you already do. A character approaching level 45 can continue questing. A group can check which boss clears are still missing in its current dungeon bracket. A crafter can plan purchases around the next skill milestone.',
        ],
        table: {
          caption: 'Legacy challenges that fit common playstyles',
          columns: ['If you mostly…', 'Look for these goals in Legacy'],
          rows: [
            ['Level and explore', 'Class milestones at 25, 45 and 60, plus the world exploration challenge.'],
            ['Craft', 'Qualifying crafting profession milestones. Check which profession and skill level the challenge names before buying materials.'],
            ['Run dungeons', 'Complete final bosses across entire dungeon brackets or finish the Lord Valthalak dungeon set chain.'],
            ['Play battlegrounds', 'Rank milestones, battleground reputation, and milestone weeks in the Field of Honor journey.'],
            ['Raid at 60', 'Boss-specific challenges, such as the Onyxia kill for Conqueror of the Lair.'],
          ],
        },
        links: [foreverGuide('Find dungeon entrances and check run goals', 'dungeons'), foreverGuide('Plan battleground ranks and reputation', 'pvp')],
      },
      {
        heading: 'Build around what your character does',
        table: {
          caption: 'Legacy perks to look for by activity',
          columns: ['Activity', 'Perks to compare', 'What they help with'],
          rows: [
            ['Questing', 'Well Rested or Thrill of Adventure', 'Rested experience or shorter recovery between kills.'],
            ['Gathering', 'Bountiful Harvest', 'Finding additional Scarce resources when you gather.'],
            ['Training professions', 'Working Overtime', 'A better chance to gain skill when using tradeskills.'],
            ['Camping', 'Field Guide or Permanence', 'Camp feature cooldown or longer buff duration.'],
            ['Farming reputation', 'Diplomat', 'Faster progress through faction standings.'],
            ['Regular groups', 'Permanence or Reagent Economy', 'Longer buffs or fewer purchasable reagents for eligible abilities.'],
          ],
        },
        paragraphs: [
          'Check prerequisites before spending several points to reach a specific perk. Spend on things you do regularly. A character who rarely crafts gets more value from fewer stops on a quest circuit than from a tradeskill bonus.',
        ],
        links: [foreverGuide('See which buffs stack at a campsite', 'professions')],
      },
      {
        heading: 'Separate challenges, perks and account rewards',
        bullets: [
          'Challenges award Legacy Points to the account. A class milestone can count for a different class, so check completion before repeating it on another character of the same class.',
          'Perks are assigned separately for each character. A gatherer and a dungeon character can use different trees even when they share earned points.',
          'The account reward track follows cumulative points. Check the next cosmetic or toy in the Legacy panel to see how close you are.',
          'Legacy progress earned under ordinary rulesets does not transfer into Hardcore. Challenges earned on Hardcore can count toward the other rulesets when that ruleset is available.',
        ],
      },
      {
        heading: 'Find a missing dungeon credit',
        steps: [
          'Open the exact bracket challenge and make a list of unchecked final bosses.',
          'Ask whether the group is doing a full clear before joining. A run for one piece of loot can end early.',
          'Check the panel after the boss dies to confirm which entry advanced. Use the challenge’s checklist when its bracket differs from a dungeon’s recommended leveling range.',
        ],
        links: [foreverGuide('Check suggested dungeon ranges', 'dungeons')],
      },
    ],
    related: ['leveling', 'professions', 'dungeons', 'pvp'],
  },
  {
    slug: 'raids',
    title: 'WoW Forever raids and Onyxia attunement',
    summary: 'Plan a level 60 run of Barrow Deeps, Hyjal Summit or Onyxia’s Lair, with entrances, boss priorities, weekly resets and attunement links.',
    updated: checked,
    art: { src: '/src/news-forever-raids-wide.webp', caption: 'The opening raid tier in World of Warcraft: Forever', credit: 'Blizzard Entertainment' },
    quickStart: [
      'Choose a raid your roster can fill and name the entrance in the invite.',
      'Bring a Drakefire Amulet on every character entering Onyxia’s Lair.',
      'For Barrow Deeps, plan the first five bosses while working toward the locked wing.',
    ],
    sections: [
      {
        heading: 'Choose a raid that fits your group',
        table: {
          caption: 'Forever launch raids for level 60 characters',
          columns: ['Raid', 'Players and bosses', 'Where to meet', 'Access'],
          rows: [
            ['Barrow Deeps', '10 players · 8 bosses', 'Winterspring, Mount Hyjal or Blackmaw Hold in Azshara', 'The first wing is open. The Brooch of the Wardens is needed for the deeper wing.'],
            ['Hyjal Summit', '20 players · 13 bosses', 'Near the World Tree Nordrassil, at the summit of Mount Hyjal', 'After the opening guardian, choose which bosses to attempt next.'],
            ['Onyxia’s Lair', '40 players · 1 boss', 'Wyrmbog in Dustwallow Marsh, near 56, 71', 'Every raider must carry their own Drakefire Amulet.'],
          ],
        },
        paragraphs: [
          'These raids have weekly lockouts. The published reset schedule for launch was Tuesday 07:00 PST in North America and Latin America, Wednesday 05:00 CET in Europe, Thursday 08:00 KST in Korea and Thursday 07:00 CST in Taiwan. Check the in-game calendar before planning around a reset or a time-zone change.',
        ],
        links: [hyjal, dustwallow, kalimdor('Winterspring map', 'winterspring'), kalimdor('Azshara and Blackmaw Hold approach', 'azshara')],
      },
      {
        heading: 'Barrow Deeps route and the Watchers door',
        paragraphs: [
          'Use the Winterspring approach near 53, 40 if you want to meet outside the Watchers’ camp. The Mount Hyjal entrance is near 70, 62. If the raid intends to use Blackmaw Hold, agree on that route before players set off.',
          'Each of the five opening bosses drops a shard. Combine all five into the Corrupted Gemstone to start Secret of the Barrow Deeps, then bring it to Thera Duskwhisper at the Watchers’ Winterspring camp. Nelanna Keeneye at the same camp sells the Intricate Filigree at Honored with the Watchers. Keep reputation objectives on your route so you can build the Brooch of the Wardens.',
          'The brooch opens Vord’anaar Prison, where Ravus and Darlissa, Del’lynar Songwood and Sonya Darkhallow await. For an early clear, set the goal around bosses you can reach and track what the group is still missing for the deeper wing.',
        ],
        table: {
          caption: 'First-night calls for the five opening Barrow Deeps encounters',
          columns: ['Encounter', 'What to call'],
          rows: [
            ['Chillhowl', 'Swap tanks as Bitter Cold builds, spread for Stalagmite Upheaval, and run against the pull of Frigid Squall.'],
            ['Khalith the Dreadspinner', 'Kite Khalith during Fixate, free the player trapped in Coiled Gallows, and assign someone to remove Ruinous Blight.'],
            ['Amethrax', 'Keep the raid away from the front, swap after Crystal Breaker, and move out of the active crystal’s pulse.'],
            ['Elder Tangleclaw', 'Start with the Fire Totem before Flame Nova ramps up. Free players caught in Crushing Waters and spread for Chain Lightning.'],
            ['Well of Sorrow', 'Spread for Power Overwhelming. Kill Corrupted Tears so players can use their pools to clear dangerous stacks.'],
          ],
        },
        links: [kalimdor('Open the Winterspring approach', 'winterspring'), hyjal],
      },
      {
        heading: 'Hyjal Summit first-pull plan',
        steps: [
          'Meet at Nordrassil and plan enough time to reach the entrance. Tell players to use the Forever Mount Hyjal map so they travel to the correct version of the zone.',
          'Start with Bandalar at the Rootspire. Hold Wild Slash away from the raid and assign an off-tank to collect Treants before they reach the healers. A player marked by Heaven’s Wrath moves away to detonate clear of the group.',
          'After the opening guardian, agree which branch fits the group and how many attempts you are spending there. Review at the branching point while the group is out of combat.',
        ],
        table: {
          caption: 'The routes to take after Bandalar',
          columns: ['Route', 'Encounters', 'First assignment'],
          rows: [
            ['Verdant Labyrinth', 'Ancient of Decay, Time-Lost Battalion, Sylvestris and Stormwraith', 'Assign disease cleanses for Mycosis and keep the Ancient’s Rotting Breath turned away.'],
            ['Undergrove', 'Old Gloomlurker, Gharalis the Abyssal, Kathris the Haunted', 'Assign a fast switch to stop the Horrors from finishing Writhing Agony on Old Gloomlurker.'],
            ['Southern Peaks', 'Priestess of the Eclipse, The Restoration of Ala’ro, Tracker Stillwind', 'Review assignments after each encounter. Plan the Priestess separately from the later fights.'],
            ['Return to the Rootspire', 'Council of Thorns, Nythus the Dreambound, The Wild King', 'Save time for the closing encounters and review positioning as the Wild King changes forms.'],
          ],
        },
        paragraphs: [
          'Barrow Deeps and Hyjal Summit received an early tuning pass after launch. For a progression night, assess whether deaths come from avoidable damage, tank pressure or healers running out of mana before changing the entire route.',
        ],
        links: [hyjal, foreverGuide('Pick a gear or consumable upgrade before the next pull', 'gearing')],
      },
      {
        heading: 'Prepare for Onyxia’s three phases',
        table: {
          caption: 'First-pull assignments for Onyxia',
          columns: ['Phase', 'Call for the raid'],
          rows: [
            ['On the ground · 100–65%', 'Tank Onyxia facing away from the raid with your back near a wall for Wing Buffet. The raid spreads at her sides, clear of her breath and tail.'],
            ['In the air · 65–40%', 'Spread for Fireball. Watch where Onyxia faces and move sideways out of Deep Breath. Assign players to catch whelps and any Lair Guards before they reach the healers.'],
            ['Landing and fear · below 40%', 'Let the tank regain control before resuming damage. Prepare fear protection for Bellowing Roar and move out of the lava eruptions.'],
          ],
        },
        paragraphs: [
          'Bring fire protection where it makes sense for your role and plan coverage for Bellowing Roar. Your own faction’s attunement route starts well before entry. Alliance starts with Helendis Riverhorn at Morgan’s Vigil. Horde starts with Warlord Goretooth in Kargath.',
        ],
        links: [foreverGuide('Follow the full Alliance or Horde Onyxia attunement', 'onyxia-attunement'), dustwallow, ['Inspect Onyxia in 3D', '/models/onyxia/']],
      },
    ],
    related: ['onyxia-attunement', 'gearing', 'dungeons', 'world-map'],
  },
  {
    slug: 'onyxia-attunement',
    title: 'Onyxia attunement and Drakefire Amulet in WoW Forever',
    summary: 'Complete the Alliance or Horde quest chain, unlock Upper Blackrock Spire access for the run, and carry your Drakefire Amulet to the raid.',
    updated: checked,
    art: { src: '/src/audio-tours/art/onyxia.webp', caption: 'Onyxia, the Black Dragon who guards the lair', credit: 'Blizzard Entertainment' },
    quickStart: [
      'Alliance: visit Helendis Riverhorn in the Burning Steppes. Horde: speak to Warlord Goretooth in the Badlands.',
      'Arrange your dungeon group by quest step, including a Seal of Ascension holder for Upper Blackrock Spire.',
      'Bring the finished Drakefire Amulet in your bags or equipped on the raiding character.',
    ],
    sections: [
      {
        heading: 'Before starting either route',
        paragraphs: [
          'The Drakefire Amulet is the entry requirement for Onyxia’s Lair in Forever. Every member of the raid needs it on their own character. The amulet can be equipped or carried in bags.',
          'Start the quest chain before level 60 if you can. Both routes require Blackrock Mountain groups. For Upper Blackrock Spire, have at least one party member bring the Seal of Ascension. For repeat visits, tell your group which quest objective you need so they can plan the correct wing and loot stop.',
        ],
        links: [burningSteppes, eastern('Searing Gorge approach to Blackrock Mountain', 'searing-gorge')],
      },
      {
        heading: 'Alliance route to the Drakefire Amulet',
        steps: [
          'Accept Dragonkin Menace from Helendis Riverhorn at Morgan’s Vigil in the Burning Steppes. Follow The True Masters through Lakeshire, Stormwind Keep and back to Marshal Maxwell at Morgan’s Vigil.',
          'Find Marshal Windsor in a Detention Block cell in Blackrock Depths and turn in Abandoned Hope when directed. Inside or around the dungeon, kill enemies until A Crumpled Up Note drops, then bring the note to Windsor.',
          'For A Shred of Hope, loot Windsor’s missing information from General Angerforge and Golem Lord Argelmach. Turn it in, then escort Windsor for Jail Break! Check that everyone working on the quest is on the same step before starting the escort.',
          'Return to Marshal Maxwell for Stormwind Rendezvous. Speak with Squire Rowe at the Stormwind gates and escort Windsor to Stormwind Keep in The Great Masquerade.',
          'Take The Dragon’s Eye to Haleh. Go deep into Mazthoril in Winterspring and step on the floor rune near 53, 56 to teleport to her. Group up if you cannot safely get past the elite enemies in the cave.',
          'Defeat General Drakkisath in Upper Blackrock Spire and loot the Blood of the Black Dragon Champion. Return to Haleh for the Drakefire Amulet.',
        ],
        links: [burningSteppes, eastern('Lakeshire in Redridge Mountains', 'redridge-mountains'), eastern('Stormwind City map', 'elwynn-forest/stormwind'), kalimdor('Mazthoril approach in Winterspring', 'winterspring')],
      },
      {
        heading: 'Horde route to the Drakefire Amulet',
        steps: [
          'Speak with Warlord Goretooth at Kargath in the Badlands for Blood and Thunder and Warlord’s Command. In Lower Blackrock Spire, defeat Highlord Omokk, War Master Voone and Overlord Wyrmthalak and collect the Important Blackrock Documents. Check near those bosses or Urok’s Tribute Pile if the documents are missing.',
          'Turn in at Kargath, then see Eitrigg and Thrall in Orgrimmar. For For The Horde!, defeat Warchief Rend Blackhand and bring his head to Thrall.',
          'Listen to Thrall for What the Wind Carries and follow The Champion of the Horde to Rexxar. He patrols the road south through Desolace toward the Twin Colossals in Feralas.',
          'Take Rexxar’s Testament to Myranda the Hag near Chillwind Camp in the Western Plaguelands. For Oculus Illusions, collect 20 Black Dragonspawn Eyes in Upper Blackrock Spire and return to her.',
          'Equip or use Myranda’s Amulet of Draconic Subversion inside Emberstrife’s den in southern Dustwallow Marsh. Take all available Test of Skulls quests and group up for the dragon kills.',
          'Return to Emberstrife between the first three skulls and the follow-up for Axtroz. Take the result to Rexxar when directed. Loot the Blood of the Black Dragon Champion from General Drakkisath in Upper Blackrock Spire and return to Rexxar for your amulet.',
        ],
        links: [eastern('Kargath in the Badlands', 'badlands'), kalimdor('Orgrimmar map', 'durotar/orgrimmar'), kalimdor('Search the roads of Desolace', 'desolace'), eastern('Western Plaguelands map', 'western-plaguelands'), dustwallow],
      },
      {
        heading: 'Plan the Horde dragon circuit',
        table: {
          caption: 'Where to hunt the dragons in the Test of Skulls',
          columns: ['Dragon', 'Zone', 'When'],
          rows: [
            ['Chronalis', 'Tanaris', 'Take this objective together with Scryer and Somnus.'],
            ['Scryer', 'Winterspring', 'Go with a group prepared for an elite dragon.'],
            ['Somnus', 'Swamp of Sorrows', 'Complete the three initial objectives before returning to Emberstrife.'],
            ['Axtroz', 'Wetlands', 'Accept the follow-up from Emberstrife before travelling.'],
          ],
        },
        links: [kalimdor('Tanaris map', 'tanaris'), kalimdor('Winterspring map', 'winterspring'), eastern('Swamp of Sorrows map', 'swamp-of-sorrows'), eastern('Wetlands map', 'wetlands')],
      },
      {
        heading: 'Check the amulet at the entrance',
        bullets: [
          'If you reach the lair and cannot enter, confirm the amulet is in the bags of the character at the portal. An amulet in the bank will not open the way.',
          'If you cannot continue the quest, retrace the last turn-in. On Alliance the note follows Abandoned Hope. On Horde the dragon disguise is used inside Emberstrife’s den.',
          'If you cannot get through Upper Blackrock Spire’s door, ask who has the Seal of Ascension before starting the run again.',
        ],
        links: [dustwallow, foreverGuide('Read the Onyxia fight plan', 'raids')],
      },
    ],
    related: ['raids', 'gearing', 'dungeons', 'world-map'],
  },
  {
    slug: 'leveling',
    title: 'WoW Forever leveling from 1 to 60',
    summary: 'Choose Alliance or Horde quest routes, slot in dungeons as you level, and use the late 50s to make level 60 easier.',
    updated: checked,
    art: { src: '/src/adventure-kalimdor.webp', caption: 'Kalimdor, one of Forever’s two mainland continents' },
    quickStart: [
      'Finish a cluster of quests near your starting inn and find a flight master before moving zones.',
      'Pick the next hub around your level and keep a second route for crowded areas or a stalled group.',
      'In the late 50s, start attunements, replace weak gear and check which endgame dungeons you can enter.',
    ],
    sections: [
      {
        heading: 'Start near a town you can return to',
        paragraphs: [
          'Do the first quests around your racial starting settlement. Skyborne start on Zephras Isle through roughly level 12. Set your Hearthstone at the inn you expect to use and learn a flight point when you reach one.',
          'Take quests that send you to the same camp or along the same road. Pull cautiously when you first enter a cave. If an elite, a long drop grind or a crowded camp stalls your loop, clear nearby objectives and try again with a group.',
        ],
        links: [foreverGuide('Follow the Skyborne start on Zephras Isle', 'skyborne'), foreverGuide('Compare camps and early professions', 'professions')],
      },
      {
        heading: 'Build a route as options open up',
        table: {
          caption: 'Quest routes by faction and level band',
          columns: ['Level', 'Alliance options', 'Horde options', 'Dungeon or detour'],
          rows: [
            ['10–20', 'Westfall, Loch Modan, Darkshore', 'The Barrens, Silverpine Forest', 'Hall of Thanes near Ironforge or Ruins of Lordaeron near Undercity.'],
            ['20–30', 'Redridge, Duskwood, Wetlands', 'The southern Barrens, Stonetalon, Hillsbrad', 'Excavation Site in Wetlands. Begin Dalaran access from your Hillsbrad hub.'],
            ['30–45', 'Stranglethorn, Arathi Highlands, Dustwallow', 'Stranglethorn, Desolace, Dustwallow', 'Try the Riverglades in the mid-30s onward. Pair it with Krol’dok Stronghold around 40–45.'],
            ['45–55', 'The Hinterlands, Tanaris, Feralas', 'The Hinterlands, Tanaris, Feralas', 'Alcaz Prison in Dustwallow. Move to Searing Gorge, Un’Goro or the Plaguelands as the older hubs thin out.'],
            ['55–60', 'Western or Eastern Plaguelands, Burning Steppes, Winterspring', 'Western or Eastern Plaguelands, Burning Steppes, Winterspring', 'Blackmaw Hold in Azshara or Shaper’s Terrace in Un’Goro.'],
          ],
        },
        paragraphs: [
          'Treat these as route options. Start with the hub where you already know a flight point and have several current quests. In contested territory, take a shorter route or bring a friend if players repeatedly catch you on the way to objectives.',
        ],
        links: [eastern('Start an Eastern Kingdoms route', ''), kalimdor('Start a Kalimdor route', ''), foreverGuide('Check every new dungeon by level', 'dungeons')],
      },
      {
        heading: 'Use the late 50s to prepare for level 60',
        steps: [
          'Set aside gold for training, repairs and riding. Visit a class trainer and replace weak gear for the role you want at 60.',
          'Start your faction’s Onyxia attunement if raiding is the plan. When forming a Blackrock group, say exactly which quest step you need.',
          'Set one dungeon gear target and one useful fallback. Choose a run that advances a quest, a gear target and Legacy credit together where possible.',
          'If you want to gather while leveling, keep an extra bag to avoid throwing materials away halfway through a long route.',
        ],
        links: [foreverGuide('Start Onyxia’s faction questline', 'onyxia-attunement'), foreverGuide('Build a fresh-60 checklist', 'gearing'), foreverGuide('Check Legacy milestones at 25, 45 and 60', 'systems')],
      },
      {
        heading: 'Recover a stalled quest route',
        bullets: [
          'If the next objective is too hard, try a second hub at your level. Finish the zone later instead of spending the session on repeated corpse runs.',
          'If your group is still recruiting, continue a circuit near the departure flight point so you can travel when it fills.',
          'If bags are full, sell and repair before accepting long collection chains. Save your Hearthstone for the turn-in loop.',
        ],
      },
    ],
    related: ['dungeons', 'gearing', 'systems', 'world-map'],
  },
  {
    slug: 'skyborne',
    title: 'WoW Forever Skyborne unlock, classes and starting zone',
    summary: 'Check Skyborne access, compare High Order and Windshaper classes and racials, and follow your route off Zephras Isle.',
    updated: checked,
    art: { src: '/src/zephras-preview.webp', caption: 'Zephras Isle, the Skyborne starting zone' },
    quickStart: [
      'Select the Forever client on the account with the Skyborne Heroic Pack or an eligible higher upgrade.',
      'Choose High Order for Alliance or Windshaper for Horde before picking a class.',
      'Follow the island quest chain through about level 12 and take its mainland travel quest.',
    ],
    sections: [
      {
        heading: 'Unlock the playable race',
        paragraphs: [
          'Active game time or a subscription includes the base game. Creating a Skyborne and playing through the Skyborne start requires the Skyborne Heroic Pack or a higher eligible Forever upgrade on the account you use to play.',
          'In the Forever character creator, choose your friends’ ruleset and faction first. If the Skyborne choice is locked, check the installed game version, account and license that have the upgrade. You can create a standard race and join your friends with base access.',
        ],
        links: [foreverGuide('Choose a Forever ruleset', 'overview'), ['WoW edition and access FAQ', '/faq/']],
      },
      {
        heading: 'Pick High Order or Windshaper',
        table: {
          caption: 'Compare Skyborne options at character creation',
          columns: ['Option', 'Faction', 'Classes', 'Racial to try'],
          rows: [
            ['High Order', 'Alliance', 'Druid, Hunter, Mage, Rogue, Warrior', 'Read Ley Line for regeneration.'],
            ['Windshaper', 'Horde', 'Druid, Hunter, Rogue, Shaman, Warrior', 'Skysight for movement speed.'],
            ['Both options', 'Your faction choice', 'Druid, Hunter, Rogue, Warrior are shared', 'Walk on Air to glide down from height.'],
          ],
        },
        paragraphs: [
          'Pick the faction that can group with your friends if you want one of the shared classes. Skyborne Druids also have race-specific visual forms. If the class you want is unavailable on a Skyborne, check the character creator’s wider list.',
        ],
        links: [foreverGuide('Compare all nine Forever classes', 'classes')],
      },
      {
        heading: 'Start on Zephras Isle',
        steps: [
          'Follow the settlement’s opening quests and combine objectives along the same path. The island storyline begins with the disappearance of the wind spirits.',
          'Use a safe, shallow drop to test Walk on Air and get a feel for where you will land. Keep following the island quest chain if you have reached roughly level 12 but have no way off the island yet.',
          'Take the mainland travel quest when it appears. Follow the handoff for your faction, then unlock the local flight path and decide whether to rebind your Hearthstone.',
        ],
        links: [zephras, foreverGuide('Pick a mainland quest route', 'leveling'), foreverGuide('Find ships, roads and flight paths', 'world-map')],
      },
      {
        heading: 'Meet friends after leaving the island',
        paragraphs: [
          'Send your friends the ruleset, faction and a mainland landmark before you start travelling. If the party starts on the other continent, use a route both sides can reach safely and learn flight points near the intended quest hub.',
        ],
        links: [eastern('Scout Eastern Kingdoms meeting points', ''), kalimdor('Scout Kalimdor meeting points', '')],
      },
    ],
    related: ['classes', 'leveling', 'world-map'],
  },
  {
    slug: 'world-map',
    title: 'WoW Forever map, boats and travel routes',
    summary: 'Find the four new areas, choose a safe boat or road, and give your party a meeting point everyone can reach.',
    updated: checked,
    art: { src: '/src/home-card-classic.webp', caption: 'The original Azeroth that Forever reimagines' },
    quickStart: [
      'Open the Forever map for the destination and confirm the continent and zone.',
      'Choose a ship or a safe road, then learn flight points for the return journey.',
      'Share an outdoor landmark with your party before splitting up to travel.',
    ],
    sections: [
      {
        heading: 'Find the new areas by what you want to do',
        table: {
          caption: 'Where Forever’s new areas connect to Azeroth',
          columns: ['Destination', 'What you are going for', 'Approach'],
          rows: [
            ['Zephras Isle', 'Skyborne start, roughly levels 1–12', 'Begin here as a Skyborne. Follow the island chain to the mainland handoff.'],
            ['The Riverglades', 'Mid-30s to mid-40s quests and Krol’dok Stronghold', 'Use the road connections around Redridge and the Badlands or sail from Steamwheedle Port in Tanaris.'],
            ['Shen’dralas', 'Stories linked to Eldre’Thalas and the Shen’dralar', 'From Desolace, take the Valley of Bones approach south.'],
            ['Mount Hyjal', 'Level-60 quests and entrances for the launch raids', 'Travel from Winterspring through Darkwhisper Gorge. For Barrow Deeps, confirm which entrance your group is using.'],
          ],
        },
        links: [zephras, eastern('Riverglades map', 'riverglades'), kalimdor('Shen’dralas map', 'shendralas'), kalimdor('Winterspring approach', 'winterspring'), hyjal],
      },
      {
        heading: 'Choose a boat or overland route',
        table: {
          caption: 'Useful Forever boat connections',
          columns: ['Route', 'Use it when', 'Before boarding'],
          rows: [
            ['Stormwind Harbor ↔ Auberdine', 'You want a direct Alliance route from Elwynn to northern Kalimdor.', 'Check the destination at the dock and learn the Auberdine flight point if you will return.'],
            ['Auberdine ↔ Menethil Harbor ↔ Southshore', 'You want to move between Darkshore and the Wetlands or Hillsbrad.', 'Confirm the stop you need before leaving the ship.'],
            ['Steamwheedle Port ↔ Powderfuse Port', 'You want to reach the Riverglades from Tanaris, or the other way around.', 'Both factions can take this ship. Plan the road from Powderfuse Port to your faction’s next hub.'],
          ],
        },
        links: [eastern('Stormwind Harbor map', 'elwynn-forest/stormwind'), kalimdor('Auberdine in Darkshore', 'darkshore'), eastern('Menethil Harbor in the Wetlands', 'wetlands'), eastern('Southshore in Hillsbrad', 'hillsbrad-foothills'), kalimdor('Steamwheedle Port in Tanaris', 'tanaris')],
      },
      {
        heading: 'Turn travel into a loop',
        steps: [
          'Bind your Hearthstone at the inn where you will turn in the most quests.',
          'Speak to flight masters in friendly settlements even if you cannot fly onward immediately. Between zones, use a road or boat until you connect the route.',
          'Finish the farthest part of your quest circuit, then hearth back when the objectives are done. Keep the hearth ready if you need to regroup with a dungeon party.',
        ],
        links: [azeroth, foreverGuide('Plan a leveling circuit', 'leveling')],
      },
      {
        heading: 'Share a meeting point your party can find',
        paragraphs: [
          'Send the continent, zone and landmark with a direct map link. For a Barrow Deeps run, say Winterspring entrance near the Watchers, Mount Hyjal entrance or Blackmaw Hold. For an offshore dungeon, have the group meet on land or at the water’s surface before crossing together.',
          'If players see a different layout, make sure the path starts with the Forever map and that they are in the same ruleset and faction in-game.',
        ],
        links: [foreverGuide('Check all nine new dungeon entrances', 'dungeons'), foreverGuide('Find the opening raid entrances', 'raids')],
      },
    ],
    related: ['leveling', 'dungeons', 'raids', 'skyborne'],
  },
  {
    slug: 'gearing',
    title: 'WoW Forever gear guide for a fresh level 60',
    summary: 'Choose which slots to replace, find Pix Xizzix in Booty Bay, and decide how far to take Dungeon Set 2 before your first raid.',
    updated: checked,
    art: { src: '/src/audio-tours/art/blackrock-mountain.webp', caption: 'Blackrock Mountain, home to Blackrock Depths and Blackrock Spire', credit: 'Blizzard Entertainment' },
    quickStart: [
      'Pick your raid role and mark your two weakest slots before looking for a group.',
      'Visit Pix Xizzix in Booty Bay before running bosses for the weekly dungeon quest.',
      'Bank your Dungeon Set 1 pieces. Start the Drakefire Amulet chain if your group plans to raid Onyxia.',
    ],
    sections: [
      {
        heading: 'Pick two upgrades for the job you play',
        paragraphs: [
          'Begin with an upgrade you can earn on purpose. Identify why the current item fails in the content you want to run, then recruit for a dungeon, save for a vendor item or commission one crafted piece. Compare the stats and set bonuses together before replacing gear you already use.',
        ],
        table: {
          caption: 'Where a fresh level 60 gets the most value',
          columns: ['Job', 'Look at first', 'Before you replace a piece'],
          rows: [
            ['Shield tank', 'Shield and chest if physical hits are the problem. Stamina on low-health slots.', 'Check whether you can survive the opener and still hold threat with the new set. Keep a resistance swap if your group needs one.'],
            ['Bear tank', 'Armor and Stamina on pieces you will wear in bear form.', 'Check the item effect in the form you use. Keep reliable threat gear for pulls you already survive.'],
            ['Healer', 'Healing power and mana stats. Seek more Intellect or regeneration when you consistently run dry.', 'Compare how long you can heal through a difficult pull and how many extra casts you need after the switch.'],
            ['Weapon damage', 'Main-hand weapon. Check weapon damage, speed, skill and the way your attacks use them.', 'Keep enough hit and the set bonuses that support your build. Test a weapon where you can stay on the target.'],
            ['Spell damage', 'Spell power for your damage school and enough hit for the target you are fighting.', 'Compare effects that require a specific school or range. Bring enough health to live through the mechanics.'],
          ],
        },
        links: [foreverGuide('Compare Forever class roles', 'classes'), items],
      },
      {
        heading: 'Route your first dungeon runs through Pix Xizzix',
        steps: [
          'Find Pix Xizzix in Booty Bay, near 28.5, 75.8 on the Stranglethorn Vale map. Pick up Show Me the Money! before looting your first Tarnished Undermine Real if the starter quest is available.',
          'At level 60, check which In Demand quest Pix is offering. Read the three targets before advertising a group. On a Dire Maul week, the targets are Alzzin the Wildshaper in East, Prince Tortheldrin in West and King Gordok in North.',
          'Confirm who can open any locked wings. Combine one quest boss with a personal loot target or a Dungeon Set 1 piece when you can. Finish the weekly before it leaves your quest log on reset.',
          'Return to Pix to turn in the weekly for an Undermine Satchel. Compare the gear at the same vendor before spending your Tarnished Undermine Real. Save for a slot that will stay useful or buy the cheaper replacement if it gets you into your next run.',
        ],
        paragraphs: [
          'On a Blackrock week, read the wing names carefully. Emperor Dagran Thaurissan is in Blackrock Depths, Overlord Wyrmthalak is in Lower Blackrock Spire and General Drakkisath is in Upper Blackrock Spire. A group advertising a short Depths run may never reach the Emperor.',
        ],
        links: [eastern('Booty Bay in Stranglethorn Vale', 'stranglethorn-vale'), kalimdor('Feralas and the Dire Maul approach', 'feralas'), burningSteppes, foreverGuide('Check new dungeon entrances for your group', 'dungeons')],
      },
      {
        heading: 'Decide how far to take Dungeon Set 2',
        paragraphs: [
          'Dungeon Set 2 upgrades your class’s Dungeon Set 1 items through quests and trades. Start with Deliana near the High Seat in Ironforge on Alliance or Mokvar in Grommash Hold, Orgrimmar on Horde. Bank each original piece the chain may ask for. Turning in a piece exchanges it, so compare the new piece and your remaining set bonuses first.',
        ],
        table: {
          caption: 'Dungeon Set 2 milestones to plan with a group',
          columns: ['Original pieces', 'Where the work takes you', 'What to prepare'],
          rows: [
            ['Bracers', 'Your faction’s capital, then Winterspring for Alliance or Silithus for Horde.', 'Bring your class bracers and read the opening quest for the required samples and payment.'],
            ['Belt and gloves', 'Mux Manascrambler in Gadgetzan, with several stops for the ghost revealer.', 'Accept the quest before gathering the objectives. Price the components before buying them.'],
            ['Boots, legs and shoulders', 'Stratholme, Dire Maul and Blackrock Depths.', 'Recruit players for the 45-minute Stratholme rescue and discuss the route while outside.'],
            ['Head and chest', 'Summoned bosses and Lord Valthalak in Upper Blackrock Spire.', 'Tell the party which summon you need, bring the current quest item and budget for the longer route.'],
          ],
        },
        paragraphs: [
          'Compare the next set bonus with the gold and group time it takes to reach it. If the bracer upgrade solves your immediate problem, finish it first and decide about the rest once you see what drops from your normal runs.',
        ],
        links: [eastern('Ironforge and the High Seat', 'dun-morogh/ironforge'), kalimdor('Orgrimmar and Grommash Hold', 'durotar/orgrimmar'), kalimdor('Gadgetzan in Tanaris', 'tanaris'), eastern('Stratholme approach in the Eastern Plaguelands', 'eastern-plaguelands')],
      },
      {
        heading: 'Get ready for one raid instead of chasing a full set',
        paragraphs: [
          'Barrow Deeps and Hyjal Summit give you places to start working on raid encounters while you keep useful dungeon or crafted items. Onyxia adds an access requirement for everyone in the raid. Start the faction quest chain before the invite so a long travel leg or missing dungeon group cannot hold up your raid.',
          'Ask your raid leader what the first pull requires. Repair, bring affordable food and consumables, and carry encounter swaps if requested. When you die, check the cause before replacing your whole setup. A stronger shield can help against repeated tank hits, while staying out of a breath is an assignment problem.',
          'Compare raid drops to your current pieces by role, including effects and set bonuses. Keep December launch raid drops you might use. Changes to several rewards are scheduled for 14 December, so check the live tooltip after the hotfix before deciding which items to replace.',
        ],
        links: [foreverGuide('Find the three launch raids and their first pulls', 'raids'), foreverGuide('Get the Drakefire Amulet for Onyxia’s Lair', 'onyxia-attunement'), foreverGuide('Compare crafted gear and consumables', 'professions')],
      },
    ],
    related: ['dungeons', 'raids', 'onyxia-attunement', 'professions', 'pvp'],
  },
  {
    slug: 'pvp',
    title: 'WoW Forever PvP, battlegrounds and Honor gear',
    summary: 'Queue the right battleground, get the most from Honor and Rank Points, and learn how to win on the Darkspear Islands.',
    updated: checked,
    art: { src: '/src/audio-tours/art/voljin.webp', caption: 'Vol’jin of the Darkspear', credit: 'Blizzard Entertainment' },
    quickStart: [
      'Open the Player vs. Player tab in your Character Pane and choose a reward you can work toward.',
      'Talk to a battlemaster in a capital city. At 60, check Wizzik Dustfizz in Gadgetzan for Field of Honor quests.',
      'For epic armor, buy the blue piece for your role and keep it for the matching Emboldened Seal.',
    ],
    sections: [
      {
        heading: 'Queue for your bracket and goal',
        paragraphs: [
          'Start at a capital battlemaster and check the bracket and bonus on offer before joining. For a group queue, get everyone together before speaking to the battlemaster. In the open world, your ruleset controls PvP flagging. A Normal character can still enter battlegrounds, where teams can include players from other eligible rulesets.',
        ],
        table: {
          caption: 'Forever battlegrounds and the first useful job in each',
          columns: ['Battleground', 'Minimum level and team size', 'What to do first'],
          rows: [
            ['Warsong Gulch', '10 · 10 per side', 'Decide who escorts your runner and who calls the enemy carrier’s route. Keep an exit clear for your own flag carrier.'],
            ['Arathi Basin', '20 · 15 per side', 'Take three bases and leave defenders who can call early. Check the map before reinforcing so you do not abandon another base.'],
            ['Darkspear Islands', '30 · 15 per side', 'Secure a scoring point before fighting for the centre flag. Keep a defender on the base you want the runner to use.'],
            ['Alterac Valley', '51 · 40 per side', 'Take and defend towers, graveyards and mines before pushing the enemy General. Capture objectives to weaken the defenders.'],
          ],
        },
        links: [eastern('Stormwind map for Alliance queues', 'elwynn-forest/stormwind'), kalimdor('Orgrimmar map for Horde queues', 'durotar/orgrimmar'), foreverGuide('Choose between Normal and PvP rulesets', 'overview')],
      },
      {
        heading: 'Track Honor, Rank Points and Marks separately',
        table: {
          caption: 'Which PvP rewards move which part of your progress',
          columns: ['Reward', 'How you earn it', 'What it does'],
          rows: [
            ['Honor', 'Player kills, battlegrounds and applicable PvP quests.', 'Spend it at PvP vendors. A highlighted battleground can increase the payout.'],
            ['Rank Points', 'Eligible battlegrounds and PvP quests, including the seasonal journey.', 'Raises your rank up to the current weekly ceiling. Spending Honor leaves your rank progress intact.'],
            ['Marks of Honor', 'Battleground completions.', 'Keep the marks for the battleground’s quests or turn-ins and check whether a reputation reward needs them.'],
          ],
        },
        paragraphs: [
          'Open the Character Pane, then Player vs. Player, to check your current rank, Rank Points and available rewards. If your goal is a rank unlock, compare the pane before and after a match and check your weekly ceiling. Alterac Valley has paid out Honor and reputation without advancing rank for some players. If it does not advance yours, try an eligible quest or a different battleground.',
          'At level 60, find Wizzik Dustfizz in Gadgetzan, near 51.8, 27.2 in Tanaris. Pick up the Field of Honor objective before queueing if it sends you to a battleground. The journey includes three tasks that also award a Legacy Point and remain available in future seasons.',
        ],
        links: [kalimdor('Gadgetzan in Tanaris', 'tanaris'), foreverGuide('Plan Legacy challenges and rewards', 'systems')],
      },
      {
        heading: 'Spend Honor without wasting a seal',
        steps: [
          'Look at the PvP trinket unlocked at Rank 2 if crowd control is costing you the opening fight. Read what your class’s trinket removes and keep it ready for the effect your opponents use to set up a kill.',
          'Buy blue armor for your actual role. A healer, melee or caster Shaman can choose a different set. Keep the blue item you want to upgrade even when you swap gear between PvE and PvP.',
          'When your rank opens the slot, use Honor to buy the matching Emboldened Seal. Verify the armor slot and role before trading it in with the blue piece.',
        ],
        table: {
          caption: 'Rank rewards to plan around',
          columns: ['Rank', 'Reward unlocked'],
          rows: [
            ['2–4', 'PvP trinket at 2, cloaks at 3, necklace at 4.'],
            ['8–10', 'Bracer and belt seals at 8, boot seal at 9, glove seal at 10.'],
            ['11', 'PvP mounts.'],
            ['12–13', 'Leg and shoulder seals at 12, chest and helm seals at 13.'],
            ['14', 'Epic weapons and the Grand Marshal or High Warlord title.'],
          ],
        },
        links: [foreverGuide('Find a class and job that suit your playstyle', 'classes'), foreverGuide('Build a separate dungeon and raid set', 'gearing')],
      },
      {
        heading: 'Win territory and score the flag on Darkspear Islands',
        paragraphs: [
          'Two teams of 15 fight over four capture points and a flag in the centre. Held points generate score over time. Deliver the central flag to a point your team controls for additional score. The first team to reach 2,000 wins.',
        ],
        steps: [
          'Split the opening group between nearby capture points and the centre. Hold a base the flag can reach before committing extra players to the middle.',
          'Call the base name and number of incoming players so the team knows where to reinforce. If you are ahead on bases, protect the points that are already generating score.',
          'Escort the runner along the route your team controls. If the destination is being overrun, redirect to another friendly base or recover control before the carrier moves in.',
          'Visit the faction’s quartermaster between matches. Alliance meets the Theramore Expeditionary Force at Northwatch Hold. Horde meets the Darkspear Raiders on the Merchant Coast north of Ratchet. Look for Mark of Honor turn-ins and compare the reputation rewards before spending.',
        ],
        links: [kalimdor('Northwatch Hold, Ratchet and the Merchant Coast in the Barrens', 'the-barrens'), ['Meet the Darkspear in the Warcraft Field Guide', '/guides/field-guide/factions/darkspear/']],
      },
    ],
    related: ['overview', 'classes', 'systems', 'gearing'],
  },
];
