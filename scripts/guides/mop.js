const pandaria = '/mists-of-pandaria/pandaria/';
const guide = slug => '/guides/mop-classic/' + slug + '/';
const zone = slug => pandaria + slug + '/';
const instance = slug => '/atlas/retail/' + slug + '/';
const art = (file, caption) => ({
  src: '/src/audio-tours/art/' + file + '.webp',
  caption,
  credit: file === 'jade-forest' ? 'WoWCosmos Concept Art' : 'Blizzard Entertainment',
});

export const mopGuides = [
  {
    slug: 'quests',
    title: 'Pandaria leveling guide from 85 to 90',
    summary: 'Start the Jade Forest campaign, follow a zone-by-zone leveling route, and unlock Pandaria flying on your main and alts.',
    updated: '2026-12-12',
    art: art('jade-forest', 'The Jade Forest, where both factions begin their Pandaria campaign'),
    quickStart: [
      'At 85, look for The King’s Command in Stormwind or The Art of War in Orgrimmar.',
      'Finish the faction introduction before leaving the Jade Forest. Learn each flight path as you go.',
      'At 90, visit your shrine in the Vale for Pandaria flying, then pick a gearing or story goal.',
    ],
    sections: [
      {
        heading: 'Enter Pandaria and reach your first hub',
        steps: [
          'Accept your faction’s opening quest and follow the quest marker to its transport. A portal to Pandaria is useful once the introduction is complete, but it can leave the opening campaign unfinished.',
          'Alliance quest around Paw’don Village and work toward Pearlfin Village. Horde begin around Honeydew Village and work with the Forest Hozen. If you log out mid-intro, track your current faction quest before taking an unrelated portal.',
          'Set your Hearthstone by a flight point when you expect several quests to return to that hub. Bundle objectives by area and hand them in on the same trip.',
        ],
        links: [['Find your landing area in the Jade Forest', zone('the-jade-forest')], ['Follow the story of Pandaria', '/tours/pandaria-mists/']],
      },
      {
        heading: 'Choose your next zone',
        paragraphs: [
          'Use these level bands to choose the next hub. If you arrive at a zone too early for its opening quests, finish a local chain or take an available dungeon quest. Skip a long round trip for a single hand-in when several nearby quests are ready.',
        ],
        table: {
          caption: 'A first character’s route through Pandaria',
          columns: ['Level', 'Zone', 'Where to go and why'],
          rows: [
            ['85–86', 'The Jade Forest', 'Complete the faction introduction and open inland hubs. Run Temple of the Jade Serpent once if you have its quests.'],
            ['86–87', 'Valley of the Four Winds or Krasarang Wilds', 'Follow Chen through the Valley and stop at Halfhill for Cooking. Use Krasarang if you want a second quest circuit.'],
            ['87–88', 'Kun-Lai Summit', 'Enter through the Veiled Stair and connect village flight paths before climbing for remote objectives.'],
            ['88–89', 'Townlong Steppes', 'Follow the Shado-Pan quest hubs west and open the paths you will reuse for reputation.'],
            ['89–90', 'Dread Wastes', 'Meet the Klaxxi and work toward Klaxxi’vess. Keep your high-level quest rewards for the level 90 gearing climb.'],
          ],
        },
        links: [['Halfhill and the Valley of the Four Winds', zone('valley-of-the-four-winds')], ['Kun-Lai Summit map', zone('kun-lai-summit')], ['Townlong Steppes map', zone('townlong-steppes')], ['Dread Wastes map', zone('dread-wastes')]],
      },
      {
        heading: 'Recover a stalled route',
        bullets: [
          'The quest giver has disappeared. Track the last quest from that hub and finish its turn-in. Escort and vehicle phases can put the follow-up in a different location.',
          'The next zone looks empty. Check its first breadcrumb and your level. Approach from the previous zone’s last hub so you can pick up any handoff on the way.',
          'The dungeon queue is taking too long. Stay in a compact quest hub while it runs, and leave your bags room for dungeon quest rewards.',
          'You want to finish the story after reaching 90. Save the last quest name and hub from each unfinished area before moving your Hearthstone.',
        ],
      },
      {
        heading: 'Unlock flying and open level 90 activities',
        paragraphs: [
          'Learn Wisdom of the Four Winds from Cloudrunner Leng at the Alliance Shrine of Seven Stars or Skydancer Shun at the Horde Shrine of Two Moons. Once that character has learned it, the trainer can sell a Tome of Four Winds Flight for an eligible level 85 or higher alt. Check the alt’s riding skill before mailing the tome.',
          'Use the shrine as your return point if you are starting endgame. Visit Chromie for Timeless Isle, start Wrathion’s chain in the Veiled Stair, or use Group Finder to see which level 90 queues you can enter now.',
        ],
        links: [['Shrines and travel in the Vale of Eternal Blossoms', zone('vale-of-eternal-blossoms')], ['Fresh level 90 gearing route', guide('gearing')], ['Reach the Timeless Isle', guide('timeless-isle')]],
      },
    ],
    related: ['gearing', 'dungeons', 'reputation', 'professions'],
  },
  {
    slug: 'classes',
    title: 'Mists of Pandaria Classic classes, specializations and talents',
    summary: 'Compare all eleven classes by role, try one of the three Monk specializations, and set up talents for dungeons, raids and solo play.',
    updated: '2026-12-12',
    quickStart: [
      'Choose the role and range you want to play on most pulls, then use the specialization picker.',
      'Bind your interrupt or dispel, personal defensive and movement button before you queue.',
      'At level 90, use a Proving Grounds trial to learn what your setup is missing.',
    ],
    sections: [
      {
        heading: 'Compare classes by available roles',
        paragraphs: [
          'Choose for the role you actually want in a group. Hunters, Mages, Rogues and Warlocks deal damage in all three of their specializations. Druid can switch among four roles, including both melee and ranged damage. If you expect to swap roles, remember to collect gear suited to both and put the new role’s essential buttons in familiar places.',
        ],
        table: {
          caption: 'Pandaria Classic class and specialization roles',
          columns: ['Class', 'Tank', 'Heal', 'Damage'],
          rows: [
            ['Death Knight', 'Blood', '—', 'Frost and Unholy, melee'],
            ['Druid', 'Guardian', 'Restoration', 'Feral melee, Balance ranged'],
            ['Hunter', '—', '—', 'Beast Mastery, Marksmanship and Survival, ranged'],
            ['Mage', '—', '—', 'Arcane, Fire and Frost, ranged'],
            ['Monk', 'Brewmaster', 'Mistweaver', 'Windwalker, melee'],
            ['Paladin', 'Protection', 'Holy', 'Retribution, melee'],
            ['Priest', '—', 'Discipline and Holy', 'Shadow, ranged'],
            ['Rogue', '—', '—', 'Assassination, Combat and Subtlety, melee'],
            ['Shaman', '—', 'Restoration', 'Enhancement melee, Elemental ranged'],
            ['Warlock', '—', '—', 'Affliction, Demonology and Destruction, ranged'],
            ['Warrior', 'Protection', '—', 'Arms and Fury, melee'],
          ],
        },
      },
      {
        heading: 'Learn the three Monk specializations',
        table: {
          caption: 'One drill for each Monk role',
          columns: ['Specialization', 'What to practise', 'How to tell it worked'],
          rows: [
            ['Brewmaster', 'Use Keg Smash to establish threat, Blackout Kick to maintain Shuffle and Purifying Brew to clear heavy Stagger.', 'Your healer sees fewer sharp health drops during large pulls, and you still have a defensive for the next dangerous attack.'],
            ['Mistweaver', 'Spread Renewing Mist and spend Chi on Uplift when several of its targets take damage. Use Soothing Mist to steady a single endangered ally.', 'You can heal a group-wide hit without exhausting your mana before the next one.'],
            ['Windwalker', 'Generate Chi with Jab, keep Rising Sun Kick in your regular priority and spend free Combo Breaker procs before they are wasted.', 'A moving target no longer leaves you capped on energy or spending every Roll at the start of the fight.'],
          ],
        },
      },
      {
        heading: 'Use talents and glyphs to solve an encounter',
        steps: [
          'At level 90, read all six talent rows and choose one talent per row. Change a talent outside combat when the location or required consumable permits it.',
          'Identify a real problem from your last run. A stun can stop a susceptible pack that needs several casts covered. A movement talent is worth more when repeatedly getting out of a hazard costs uptime.',
          'Read the Glyphs tab separately. Check a glyph’s trade-off and make sure it applies to your specialization before equipping it.',
          'Practice the changed setup under the same conditions. A solo trial exposes missed interrupts and defensives. A normal dungeon also tests target swaps, line of sight and movement around other players.',
        ],
        links: [['Test your role in the Proving Grounds', guide('proving-grounds')], ['Pick a first level 90 dungeon', guide('dungeons')]],
      },
      {
        heading: 'Set up for your first group',
        bullets: [
          'Tank. Move nameplates and target cast bars where you can see them. Put taunt and a defensive on distinct keys. Wait for the healer after a hard pull.',
          'Healer. Show dispellable effects and range on party frames. Bind an emergency single-target heal and a group-wide cooldown separately.',
          'Damage. Mark the priority target in a pack, know which casts must stop, and keep a personal defensive for damage you cannot step out of.',
          'Switching roles. Check your loot specialization, weapon, trinkets and action bars before you accept the ready check.',
        ],
      },
    ],
    related: ['quests', 'dungeons', 'proving-grounds', 'challenge-modes'],
  },
  {
    slug: 'dungeons',
    title: 'Pandaria Classic dungeons and Season 3 Celestial difficulty',
    summary: 'Choose a Normal, Heroic or Celestial run, find dungeon entrances, and spend August Stone Clusters on targeted Season 3 upgrades.',
    updated: '2026-12-12',
    art: art('jade-forest', 'The Temple of the Jade Serpent stands in eastern Jade Forest'),
    quickStart: [
      'Quest and run Normals from 85. At 90, check Group Finder for the queues you can enter.',
      'Choose Celestial difficulty for Phase 5 raid catch-up. Season 3 uses August Stone Clusters.',
      'Preview your target at your shrine’s exchange before buying a slot you could replace next run.',
    ],
    sections: [
      {
        heading: 'Choose the right dungeon difficulty',
        table: {
          caption: 'Pandaria dungeon modes and when to use them',
          columns: ['Mode', 'How to start', 'Best reason to run it'],
          rows: [
            ['Normal', 'Queue while leveling as the relevant dungeons unlock.', 'Quest hand-ins, experience and an introduction to the route.'],
            ['Heroic', 'At level 90, use the Heroic queue once its gear requirement is met.', 'Baseline upgrades and boss practice before harder pulls.'],
            ['Celestial', 'Use the dedicated level 90 Dungeon Finder queue. Check any gear requirement on the live listing.', 'Raid catch-up items, August Stone Clusters in Season 3 and some Legendary Cloak objectives.'],
            ['Challenge', 'Form a five-player party and set the difficulty at the entrance.', 'Timed routes, medal rewards and dungeon teleports.'],
          ],
        },
        paragraphs: [
          'A failed queue check can point to gear, level or a party member’s eligibility. Read the tooltip on the selected difficulty before buying an item. In the Dungeon Journal, choose the exact difficulty and loot specialization. The same boss can have different drops or a different item level in another mode.',
        ],
        links: [['Plan your Challenge Mode route', guide('challenge-modes')]],
      },
      {
        heading: 'Clear Stormstout Brewery',
        table: {
          caption: 'Stormstout Brewery boss actions',
          columns: ['Boss', 'What to do'],
          rows: [
            ['Ook-Ook', 'Stay off his front when Ground Pound begins. Ride a rolling barrel into him when the path is clear.'],
            ['Hoptallus', 'Move out of Furlwind and away from the turning Carrot Breath. Use the hammers Boppers drop to clear grouped virmen.'],
            ['Yan-Zhu the Uncasked', 'Read the brew mechanics that are active. Break the adds’ healing or shielding first. Use the bubbles to get above Suds when that mechanic appears.'],
          ],
        },
        paragraphs: [
          'Take dungeon quests at the entrance and tell the party if you need the recipe books for Family Secrets. Check the quest tracker before leaving, since the group may skip a room you need.',
        ],
        links: [['Stormstout Brewery floor map', instance('stormstout-brewery')], ['Temple of the Jade Serpent floor map', instance('temple-of-the-jade-serpent')]],
      },
      {
        heading: 'Start your first Celestial run',
        steps: [
          'Queue for Celestial difficulty. Check how the party will call its Celestials before the first boss. In Season 3, coordinating all four summons grants the brief Celestial Witness buff.',
          'Destroy Kor’kron Banners that empower the pull, and mark a dangerous caster. Have one player call the boss’s reinforcement mechanic while someone else covers interrupts.',
          'Track the Season 3 August Stone Clusters you earn. Older Fragments and Shards are separate currencies with older stock and quest uses.',
          'Visit Sendala the Timeless at your faction’s Pandaria shrine and inspect the item, currency and slot before buying. Check the vendor tooltip for the Celestial version’s item level.',
        ],
        links: [['Vale of Eternal Blossoms shrine map', zone('vale-of-eternal-blossoms')], ['Horde Shrine of Two Moons map', zone('vale-of-eternal-blossoms/shrine-of-two-moons')], ['Work on the cloak while gearing', guide('legendary-cloak')]],
      },
      {
        heading: 'Find your dungeon entrance',
        paragraphs: [
          'Jade Forest contains the Temple of the Jade Serpent. Stormstout Brewery is in the Valley of the Four Winds. Mogu’shan Palace is in the Vale of Eternal Blossoms, while Mogu’shan Vaults is the raid in Kun-Lai Summit. Pin the correct dungeon before you travel to a premade run.',
        ],
        links: [['Mogu’shan Palace floor map', instance('mogushan-palace')], ['Gate of the Setting Sun floor map', instance('gate-of-the-setting-sun')], ['Siege of Niuzao Temple floor map', instance('siege-of-niuzao-temple')]],
      },
    ],
    related: ['gearing', 'challenge-modes', 'raids', 'legendary-cloak'],
  },
  {
    slug: 'gearing',
    title: 'Pandaria Classic gearing guide for a fresh level 90',
    summary: 'Replace weak slots with Timeless Isle gear, turn Celestial dungeon currency into specific upgrades, and prepare for Siege of Orgrimmar.',
    updated: '2026-12-12',
    art: art('pandaria-vale', 'The Vale of Eternal Blossoms is home to both faction shrines and their gear vendors'),
    quickStart: [
      'Choose your main loot specialization and list your three weakest slots.',
      'Open Timeless Isle tokens to fix armor gaps, then use Celestial dungeons to target missing items.',
      'Start the Legendary Cloak chain before your first long dungeon or raid session.',
    ],
    sections: [
      {
        heading: 'Pick the next upgrade source',
        table: {
          caption: 'Phase 5 gearing options by character need',
          columns: ['Your bottleneck', 'Start here', 'Make this decision'],
          rows: [
            ['Several low armor pieces', 'Timeless Isle chests, mobs and armor tokens', 'Use ordinary 496 tokens on weak slots. Use a Burden of Eternity on a suitable token before opening it if the resulting 535 piece is worth the investment.'],
            ['Weak weapon, ring or trinket', 'Dungeon Journal, Celestial exchange and Timeless Isle vendors', 'Compare the exact slot and effect. A bag of armor tokens will leave some gear gaps.'],
            ['One piece away from a tier bonus', 'Current Celestial vendor stock and Siege loot', 'Check which slot completes the set. Compare the bonus against your strongest off-piece.'],
            ['Ready for organized raids', 'A 10- or 25-player Siege of Orgrimmar Normal group', 'Ask how far the group plans to go and check the lockout before joining.'],
          ],
        },
        links: [['A first lap of the Timeless Isle', guide('timeless-isle')], ['Prepare for Siege of Orgrimmar', guide('raids')]],
      },
      {
        heading: 'Spend dungeon currency on a real gap',
        steps: [
          'Set your loot specialization before a queue or before using a token. Inspect a specific upgrade’s stat, item version and currency at the exchange.',
          'Run Celestial dungeons for August Stone Clusters in Season 3. Preview the exact gear slot at your shrine before buying. Keep enough currency for any active cloak objectives you intend to buy.',
          'Use the Dungeon Journal to identify one boss drop that would save a purchase. Buy the reliable upgrade first if the alternative needs a group or lockout you cannot access.',
          'Gem, enchant and reforge gear you expect to use for a while. Open the upgrade vendor’s preview before investing points. The currencies and steps depend on the item.',
        ],
        links: [['Season 3 Celestial runs and their exchange', guide('dungeons')], ['Halfhill Cooking and profession consumables', guide('professions')]],
      },
      {
        heading: 'Build a first-week checklist',
        bullets: [
          'First session. Open Timeless Isle access, repair weak armor slots, and speak to Wrathion in the Veiled Stair.',
          'Before the first raid. Pick your loot spec, fill sockets on retained pieces, buy your food and flask, and test your basic gameplay in a dungeon or solo trial.',
          'After the first clear. Make a short list of bosses and vendor items that would actually improve your character. Check your saved instances before joining another group.',
          'While catching up on an alt. Save suitable account-bound Timeless tokens, then verify your alt’s specialization before opening them.',
        ],
        links: [['Start Wrathion’s Legendary Cloak', guide('legendary-cloak')], ['Choose a Proving Grounds trial', guide('proving-grounds')]],
      },
    ],
    related: ['dungeons', 'timeless-isle', 'legendary-cloak', 'raids'],
  },
  {
    slug: 'raids',
    title: 'Pandaria Classic raids and Siege of Orgrimmar boss guide',
    summary: 'Find all five Pandaria raid entrances and prepare for Siege of Orgrimmar with a mechanic and assignment checklist for every boss.',
    updated: '2026-12-12',
    art: art('raid-siege-orgrimmar-garrosh', 'Garrosh Hellscream, the final boss of Siege of Orgrimmar'),
    quickStart: [
      'Meet outside Siege of Orgrimmar in the Vale of Eternal Blossoms near Mogu’shan Palace.',
      'Confirm 10 or 25 players and Normal or Heroic, then check your saved instances before accepting an in-progress invite.',
      'Assign the mechanic that can wipe the raid on the next boss, then name a backup.',
    ],
    sections: [
      {
        heading: 'Find the right raid entrance',
        table: {
          caption: 'Pandaria raid entrances and reasons to visit',
          columns: ['Raid', 'Entrance', 'Why go'],
          rows: [
            ['Mogu’shan Vaults', 'Kun-Lai Summit', 'Opening raid tier, the Elegon encounter and early Legendary Cloak sigils.'],
            ['Heart of Fear', 'Dread Wastes', 'Mantid encounters leading to Grand Empress Shek’zeer and early cloak sigils.'],
            ['Terrace of Endless Spring', 'The Veiled Stair', 'Sha of Fear and an early Legendary Cloak handoff.'],
            ['Throne of Thunder', 'Isle of Thunder', 'Lei Shen, Shado-Pan Assault reputation and mid-chain cloak objectives.'],
            ['Siege of Orgrimmar', 'Vale of Eternal Blossoms', 'The Phase 5 raid, Tier 16 and the conclusion of Wrathion’s chain.'],
          ],
        },
        links: [['Mogu’shan Vaults floor map', instance('mogushan-vaults')], ['Heart of Fear floor map', instance('heart-of-fear')], ['Terrace of Endless Spring floor map', instance('terrace-of-endless-spring')], ['Throne of Thunder floor map', instance('throne-of-thunder')], ['Siege of Orgrimmar floor map', instance('siege-of-orgrimmar')]],
      },
      {
        heading: 'Set up a Siege of Orgrimmar run',
        paragraphs: [
          'Start with a 10- or 25-player Normal group to learn the fights. Confirm the planned boss kills and loot rules before setting out. Normal and Heroic have distinct mechanics and loot. Use the Dungeon Journal for the exact difficulty before calling an assignment.',
          'Bring the food, flask and materials your group expects. Put raid markers down before pulling. Assign someone to call target swaps and have a named backup for jobs such as mine soaking, prison releases or the Blackfuse conveyor.',
        ],
        links: [['Gearing before your first Siege group', guide('gearing')], ['Siege of Orgrimmar audio tour', '/tours/raid-siege-of-orgrimmar/']],
      },
      {
        heading: 'Vale of Eternal Sorrows and Gates of Retribution',
        table: {
          caption: 'Siege bosses 1–8 and first-pull assignments',
          columns: ['Boss', 'Assign or call this'],
          rows: [
            ['Immerseus', 'Split around the room before the boss divides. Damage dark Sha Puddles and heal the friendly Contaminated Puddles.'],
            ['Fallen Protectors', 'Control which boss reaches its Desperate Measures threshold first. Save damage and healing cooldowns for the resulting adds and prepare to finish all three close together.'],
            ['Norushen', 'Send players into their role-specific Purifying Trials in an agreed order. Assign who absorbs Residual Corruption from defeated Manifestations.'],
            ['Sha of Pride', 'Assign nearby players to the Titan Runes that release Corrupted Prison. Coordinate who clears the Mark of Arrogance and when.'],
            ['Galakras', 'Send an assigned team up each tower to operate the cannons. Save raid-wide healing tools for the dragon’s ground phase.'],
            ['Iron Juggernaut', 'Assign defensive cooldowns for players clearing Crawler Mines. Pick positions that let players recover from the siege phase knockback.'],
            ['Kor’kron Dark Shaman', 'Place damaging ground effects away from the group’s movement path. Keep melee clear of Foul Slimes and have ranged players kill them.'],
            ['General Nazgrim', 'Stop boss damage during Defensive Stance if your strategy calls for it. Turn to dangerous adds quickly and interrupt healing.'],
          ],
        },
      },
      {
        heading: 'The Underhold and Downfall',
        art: art('boss-spoils-of-pandaria', 'Spoils of Pandaria, a split-room encounter in the Underhold'),
        table: {
          caption: 'Siege bosses 9–14 and first-pull assignments',
          columns: ['Boss', 'Assign or call this'],
          rows: [
            ['Malkorok', 'Assign coverage for Imploding Energy impacts and move out of the remembered Arcing Smash sectors before Breath of Y’Shaarj.'],
            ['Spoils of Pandaria', 'Split the raid into two balanced teams. Open crate groups at a pace each side can kill and confirm both sides can reach their levers in time.'],
            ['Thok the Bloodthirsty', 'Plan healing around Deafening Screech and send the fixated player down a safe kite path. Assign who handles the jailer and opens the next prisoner cage.'],
            ['Siegecrafter Blackfuse', 'Assign conveyor teams and call the weapon to destroy on each belt. Set backup players before the pull.'],
            ['Paragons of the Klaxxi', 'Mark a kill order. Swap to the agreed active Paragon rather than spreading damage before the next target heals.'],
            ['Garrosh Hellscream', 'Set a Desecrated Weapon drop area, mark a safe route past Iron Stars and assign quick crowd control and damage for mind-controlled allies.'],
          ],
        },
        links: [['Garrosh and the siege in the raid audio tour', '/tours/raid-siege-of-orgrimmar/'], ['Finish Judgment of the Black Prince', guide('legendary-cloak')]],
      },
      {
        heading: 'Run older raids with one clear goal',
        paragraphs: [
          'For Elegon in Mogu’shan Vaults, put each damage dealer in an Energy Charge lane. When a charge reaches its Empyreal Focus, move out before the central floor disappears. On a wipe, fix the lane that failed before changing the whole strategy.',
          'For a cloak step, track the exact objective before taking an old raid lockout. If you only need a dungeon alternative or can buy the quest item, compare that route before organizing a full clear.',
        ],
        links: [['Throne of Thunder audio tour', '/tours/raid-throne-of-thunder/'], ['Lei Shen in the model viewer', '/models/lei-shen/'], ['Isle of Thunder map', zone('isle-of-thunder')]],
      },
    ],
    related: ['gearing', 'dungeons', 'legendary-cloak', 'classes'],
  },
  {
    slug: 'professions',
    title: 'Pandaria Classic professions, crafting and Halfhill Cooking',
    summary: 'Pick profession pairs by the items you need, level Cooking with Sungshin Ironpaw, and use Sunsong Ranch to supply your chosen recipes.',
    updated: '2026-12-12',
    art: { src: '/src/adventure-pandaria.webp', caption: 'The fields of the Valley of the Four Winds' },
    quickStart: [
      'Pair gathering and crafting if you want a self-supplied character.',
      'Start Cooking at Sungshin Ironpaw in Halfhill and unlock one Way before leveling all six.',
      'Combine ten Motes into a Spirit of Harmony and reserve it for a recipe or material exchange you will use.',
    ],
    sections: [
      {
        heading: 'Pick a profession around its output',
        table: {
          caption: 'Useful self-supplied profession pairings',
          columns: ['Goal', 'Pair', 'Before spending gold'],
          rows: [
            ['Raid potions and flasks', 'Herbalism and Alchemy', 'Check how you learn the actual potion or flask and compare the herb price with the finished item.'],
            ['Plate, weapons or ore products', 'Mining and Blacksmithing', 'Check the recipe’s source and standing requirement with the Klaxxi.'],
            ['Gems and rings', 'Mining and Jewelcrafting', 'Choose the gem or recipe your character uses before buying ore for prospecting.'],
            ['Leather and mail', 'Skinning and Leatherworking', 'Confirm armor type and the recipe’s required leather, scales or daily materials.'],
            ['Bags and enchants', 'Tailoring and Enchanting', 'Budget cloth separately from the gear you plan to disenchant. This pair has no dedicated gathering profession.'],
          ],
        },
        paragraphs: [
          'Ten Motes of Harmony make one Spirit of Harmony. Check whether the recipe binds the material or finished item to the crafter. Compare what buying or exchanging the inputs would cost before using your saved Spirits.',
        ],
        links: [['Klaxxi, Tillers and recipe reputations', guide('reputation')], ['Dread Wastes and Klaxxi territory', zone('dread-wastes')]],
      },
      {
        heading: 'Start Cooking in Halfhill',
        steps: [
          'Find Sungshin Ironpaw at Halfhill Market. Learn and cook the next inexpensive recipe until she offers a new one. Plan for Golden Carp and Wildfowl Breast as you progress through her early recipes.',
          'Complete So You Want to Be a Chef… and Ready for Greatness. Cook five Sliced Peaches and then five Rice Pudding to unlock the Ways at 525.',
          'Pick a Way by the food you want to use. Talk to its trainer and preview the recipe’s ingredients before buying a full stack.',
          'Check Nam Ironpaw’s offers if you are short an ingredient. Exchange a surplus only when the reward saves a trip or costs less than buying directly.',
        ],
        links: [['Find Halfhill in the Valley of the Four Winds', zone('valley-of-the-four-winds')]],
      },
      {
        heading: 'Choose a Cooking specialty',
        table: {
          caption: 'The six Ways of Pandaren Cooking',
          columns: ['Way', 'Food focus'],
          rows: [
            ['Grill', 'Strength'],
            ['Wok', 'Agility'],
            ['Pot', 'Intellect'],
            ['Oven', 'Stamina'],
            ['Steamer', 'Spirit'],
            ['Brew', 'Drinks'],
          ],
        },
        paragraphs: [
          'Start with your main role’s food and compare its market price with a feast before cooking in bulk. Pick a second Way when your raid or alt will actually use its recipes.',
        ],
      },
      {
        heading: 'Supply your weekly food from Sunsong Ranch',
        steps: [
          'Meet Farmer Yoon at Sunsong Ranch and complete the opening farm quests.',
          'Choose seeds around one planned recipe. Remove the weeds or pests that the plant’s state indicates, then return to harvest after it grows.',
          'Complete the Tillers’ plot expansion quests when they appear. Build the habit of planting for next week’s meals before you leave Halfhill.',
          'Sell surplus or exchange ingredients only after reserving what your main and alts will use.',
        ],
        links: [['Earn Tillers reputation and unlock more plots', guide('reputation')], ['Plan consumables for Siege of Orgrimmar', guide('raids')]],
      },
    ],
    related: ['reputation', 'quests', 'gearing', 'raids'],
  },
  {
    slug: 'reputation',
    title: 'Pandaria Classic reputation guide and faction rewards',
    summary: 'Find Pandaria faction hubs, pick a route for a mount, farm or recipe, and double future gains with eligible Grand Commendations.',
    updated: '2026-12-12',
    art: art('taran-zhu', 'Taran Zhu leads the Shado-Pan'),
    quickStart: [
      'Pick a reward first and check its faction, standing, vendor and price.',
      'At Revered, use the faction’s Grand Commendation if that faction offers one.',
      'For Phase 5 catch-up gear, start with Timeless Isle or Celestial dungeons while you work on mount and recipe reputations.',
    ],
    sections: [
      {
        heading: 'Pick a reputation by its reward',
        table: {
          caption: 'Pandaria factions and the fastest place to get started',
          columns: ['Faction', 'Where to start', 'What to chase'],
          rows: [
            ['The Tillers', 'Farmer Yoon at Sunsong Ranch, Halfhill', 'Farm plots and ingredients. Progress with individual farmers separately from the main faction.'],
            ['Order of the Cloud Serpent', 'The Arboretum, Jade Forest', 'A hatchling and riding progression. Do the introductory egg quests before counting on daily work and Onyx Egg turn-ins.'],
            ['The Klaxxi', 'Klaxxi’vess through the Dread Wastes campaign', 'Blacksmithing recipes and faction rewards. Open the hub while leveling.'],
            ['The Lorewalkers', 'Seat of Knowledge, above Mogu’shan Palace', 'Story achievements and the Disc of the Red Flying Cloud. Finish complete monument sets and turn in the stories to Lorewalker Cho.'],
            ['The Anglers', 'Anglers Wharf, Krasarang Wilds', 'Fishing rewards. Take Nat Pagle’s friendship objectives separately if you want his rewards.'],
            ['Emperor Shaohao', 'Celestial Court, Timeless Isle', 'The Heavenly Golden Cloud Serpent at Exalted plus 100,000 Timeless Coins. Budget reputation and coins separately.'],
          ],
        },
        links: [['Halfhill map', zone('valley-of-the-four-winds')], ['Jade Forest and the Arboretum', zone('the-jade-forest')], ['Krasarang Wilds and Anglers Wharf', zone('krasarang-wilds')], ['Timeless Isle currency and routes', guide('timeless-isle')]],
      },
      {
        heading: 'Build a daily route you can maintain',
        steps: [
          'Check the vendor first. Write down the exact reward and the standing before starting a grind.',
          'Finish the faction’s opening quest chain before looking for dailies. Return to the correct hub and track today’s objectives together.',
          'Pick one reputation at each stop and group nearby pickups with leveling, Cooking or raid errands. Use the Hearthstone to return to your shrine afterward.',
          'At Revered, check whether the faction offers a Grand Commendation. Use it before the next hand-in to speed eligible future gains across the account.',
        ],
      },
      {
        heading: 'Separate factions with similar names',
        table: {
          caption: 'Shado-Pan and Isle of Thunder reputation routes',
          columns: ['Name in the Reputation pane', 'Where progress comes from'],
          rows: [
            ['Shado-Pan', 'The faction campaign and daily hubs in Townlong Steppes.'],
            ['Shado-Pan Assault', 'Throne of Thunder objectives, including eligible raid enemies and bosses. Check the raid associated with the item.'],
            ['Kirin Tor Offensive or Sunreaver Onslaught', 'Alliance or Horde activities on the Isle of Thunder. Start at your faction’s camp and follow the island campaign.'],
          ],
        },
        links: [['Shado-Pan faction field entry', '/guides/field-guide/factions/shado-pan/'], ['Townlong Steppes map', zone('townlong-steppes')], ['Isle of Thunder map', zone('isle-of-thunder')], ['Throne of Thunder floor map', instance('throne-of-thunder')]],
      },
      {
        heading: 'Pick separate loops for farms and raid gear',
        paragraphs: [
          'Farm and recipe rewards can stay valuable even after your character outgrows a faction’s equipment. If your main goal is Siege progression, use the dungeon exchange or island tokens to gear up and reserve your daily circuit for collectibles, tradeskills or cloak reputation.',
        ],
        links: [['Cooking and farming in Halfhill', guide('professions')], ['Current gearing sources', guide('gearing')]],
      },
    ],
    related: ['professions', 'quests', 'timeless-isle', 'raids'],
  },
  {
    slug: 'pet-battles',
    title: 'Pandaria Classic pet battles, capture and leveling guide',
    summary: 'Train in Stormwind or Orgrimmar, catch and level a three-pet team, and beat tamers by choosing attacks for each opposing family.',
    updated: '2026-12-12',
    quickStart: [
      'Learn Battle Pet Training from Audrey Burnhep in Stormwind or Varzok in Orgrimmar.',
      'Equip a pet and start against low-level wild pets in Elwynn Forest or Durotar.',
      'Unlock your trap and weaken a capturable opponent below 35% health.',
    ],
    sections: [
      {
        heading: 'Unlock the Pet Journal and capture a wild pet',
        steps: [
          'Train and take Learning the Ropes. Open the Pet Journal, assign a pet and follow the paw icons for eligible wild battles.',
          'Win battles until one pet reaches level 3 and the trap becomes available. Keep an attack low enough to leave the target alive.',
          'Bring a capturable opponent below 35% health. Use the trap and retry if it fails. You can only capture one pet per battle, so choose the target before using it.',
          'Finish the battle, then compare the new pet’s quality, family and active moves in the Pet Journal.',
        ],
      },
      {
        heading: 'Line up attacks against the opposing family',
        table: {
          caption: 'Example attack-family matchups',
          columns: ['Opponent family', 'Use this attack family', 'Why it helps'],
          rows: [
            ['Aquatic', 'Flying', 'Flying attacks hit harder and a healthy Flying pet can often act first.'],
            ['Beast', 'Mechanical', 'A Mechanical attack can protect your team from a Beast’s stronger finish at low health.'],
            ['Mechanical', 'Elemental', 'Plan for its one-time return after being knocked out.'],
            ['Flying', 'Magic', 'Pressure it early to remove its speed advantage at high health.'],
            ['Undead', 'Critter', 'Use the final round after its apparent defeat to survive, rather than spending a finishing ability for no benefit.'],
          ],
        },
        paragraphs: [
          'Read the icon on each equipped move. A pet can use attacks from other families. Pick three pets whose active moves cover different weaknesses, and check the opponent’s speed before risking a low-health swap.',
        ],
      },
      {
        heading: 'Level a core team and start the tamer circuit',
        steps: [
          'Level your first three-pet team together. Use the starter-zone tamer quests as a route and move to wild pets near your team’s level when the next trainer gives you trouble.',
          'Use Revive Battle Pets between fights. If it is on cooldown, use bandages or visit a Stable Master.',
          'Build toward one dependable level 25 team. Try a second pet for a matchup that repeatedly stops you, then continue the tamer chain through the continents toward Pandaria.',
          'For an experienced team, swap in a lower-level pet for a turn it can survive, then finish with your stronger pets. Keep the learner alive to receive experience.',
        ],
        links: [['Pandaria world map for your tamer route', pandaria], ['The Jade Forest map', zone('the-jade-forest')]],
      },
      {
        heading: 'Choose a collection goal after level 25',
        bullets: [
          'Tamer progress. Keep a counter for the family that beats you most often and reserve your healing cooldowns for back-to-back fights.',
          'Rare captures. Inspect quality before trapping. Save a compatible Battle-Stone for a favorite pet that is hard to find at Rare.',
          'Timeless Isle collectibles. Prepare multiple max-level teams before the Celestial Tournament and inspect its currency rewards at the island vendor.',
        ],
        links: [['Reach the Timeless Isle and Celestial Tournament', guide('timeless-isle')]],
      },
    ],
    related: ['quests', 'timeless-isle', 'reputation'],
  },
  {
    slug: 'scenarios',
    title: 'Pandaria Classic scenarios and Heroic scenario objectives',
    summary: 'Queue three-player scenarios, choose a story or reward route, and prepare for Heroic timers and bonus objectives.',
    updated: '2026-12-12',
    art: art('pandaria-vale', 'The Vale of Eternal Blossoms, setting of the Crypt of Forgotten Kings'),
    quickStart: [
      'At 90, open Group Finder and choose Scenarios.',
      'Queue Normal with any role mix. Form a premade group of three for Heroic.',
      'Read the current stage and bonus objective before anyone starts the next pull.',
    ],
    sections: [
      {
        heading: 'Choose Normal or Heroic',
        table: {
          caption: 'Scenario queue and reward differences',
          columns: ['Mode', 'Group', 'When to choose it'],
          rows: [
            ['Normal', 'Queue through Group Finder with any combination of roles.', 'Learn objective order, follow the story or fill a short break between group activities.'],
            ['Heroic', 'Bring a premade group of three for the selected Heroic scenarios.', 'Complete the harder stages and work on bonus objectives for extra rewards.'],
            ['Proving Grounds', 'Queue for a solo trial with Trial Master Rotun.', 'Practice damage, healing or tanking through a series of waves.'],
          ],
        },
        paragraphs: [
          'Check the queue tooltip for your character’s eligibility and the reward on the run you are choosing. Three damage dealers can finish many Normal scenarios. Bring personal healing, a defensive and a way to stop a cast if the group has no healer.',
        ],
        links: [['Solo Proving Grounds trials', guide('proving-grounds')]],
      },
      {
        heading: 'Pick a scenario for your group',
        table: {
          caption: 'First-run actions in five scenarios',
          columns: ['Scenario', 'Where it takes place', 'What to do'],
          rows: [
            ['Arena of Annihilation', 'Kun-Lai Summit', 'Clear arena opponents in sequence. Side-step Little Liuyang’s Flame Walls and recover between stages.'],
            ['A Brewing Storm', 'Thunderpaw Peak, Jade Forest', 'Help Blanche make her brew, put out fires when directed, then escort her through to Borokhula the Destroyer.'],
            ['Crypt of Forgotten Kings', 'Vale of Eternal Blossoms', 'Stay together through passages with floor traps. Save movement for the next hazard rather than racing ahead through a corner.'],
            ['Assault on Zan’vess', 'Dread Wastes', 'Finish the aircraft objectives before moving to the ground assault on Commander Tel’vrak.'],
            ['Theramore’s Fall', 'Dustwallow Marsh', 'Choose your faction’s version and follow its objectives through the port and the city.'],
          ],
        },
        links: [['Thunderpaw Peak’s Jade Forest region', zone('the-jade-forest')], ['Kun-Lai Summit map', zone('kun-lai-summit')], ['Vale of Eternal Blossoms map', zone('vale-of-eternal-blossoms')]],
      },
      {
        heading: 'Finish a Heroic bonus objective',
        steps: [
          'Queue A Brewing Storm or Crypt of Forgotten Kings if you already know its stage transitions and can coordinate with two friends.',
          'Read the exact bonus when it appears. If it is a timed objective, finish preparation before the stage starts. Assign one player to call the timer and another to handle the required interaction.',
          'Protect your run from a repeatable mistake. Bring group control when enemies overwhelm a stage, a defensive for unavoidable damage and an interrupt for healing or dangerous casts.',
          'After the clear, check the result and Daily Bonus before queuing again. If you missed the bonus, identify the stage that cost the time rather than adding a riskier pull everywhere.',
        ],
      },
    ],
    related: ['dungeons', 'quests', 'proving-grounds', 'challenge-modes'],
  },
  {
    slug: 'challenge-modes',
    title: 'Pandaria Classic Challenge Mode routes, timers and rewards',
    summary: 'Set up a timed five-player run, compare Gold targets and enemy counts, and rehearse routes for Temple of the Jade Serpent and Gate of the Setting Sun.',
    updated: '2026-12-12',
    art: art('jade-forest', 'The Jade Forest contains the Temple of the Jade Serpent Challenge Mode'),
    quickStart: [
      'At level 90, clear the dungeon on Heroic if its Challenge entry is still locked.',
      'Make a five-player premade and set the dungeon to Challenge before entering.',
      'Plan the required enemy count and a backup pack before starting the timer.',
    ],
    sections: [
      {
        heading: 'Form the party and choose the medal',
        steps: [
          'Check the Challenges tab for the target and enemy count. Classic adds Platinum and Diamond above Gold. Use the current in-game thresholds for the faster medals.',
          'Form a five-player party with known interrupt, movement and cooldown coverage. Set Dungeon Difficulty to Challenge and travel to the portal.',
          'Check your character after scaling. Gear above item level 463 scales down. Bring pieces with useful stats at that scale and check how each item behaves inside.',
          'Agree on the first large pull, your Bloodlust or equivalent timing and what to do after a death. Start the run when all five are ready.',
        ],
        links: [['Practice the route in a dungeon first', guide('dungeons')], ['Test your role before timing a group', guide('proving-grounds')]],
      },
      {
        heading: 'Choose a Gold target',
        table: {
          caption: 'Gold times and required trash kills in Pandaria Classic',
          columns: ['Dungeon', 'Gold', 'Enemies'],
          rows: [
            ['Gate of the Setting Sun', '13:00', '25'],
            ['Mogu’shan Palace', '12:00', '20'],
            ['Scarlet Halls', '13:00', '50'],
            ['Scarlet Monastery', '13:00', '40'],
            ['Scholomance', '19:00', '35'],
            ['Shado-Pan Monastery', '21:00', '32'],
            ['Siege of Niuzao Temple', '17:30', '65'],
            ['Stormstout Brewery', '12:00', '25'],
            ['Temple of the Jade Serpent', '15:00', '45'],
          ],
        },
        paragraphs: [
          'Use the in-game counter at each boss to catch a missing enemy before the final room. A safe repeatable pull saves more time than an ambitious double pull that repeatedly costs deaths.',
        ],
      },
      {
        heading: 'Rehearse the Temple of the Jade Serpent',
        steps: [
          'Plan for 45 enemies before the last boss. Mark a fallback pack on the map before you skip anything.',
          'At Wise Mari, clear the Corrupted Waters and move with the rotating jet when Wash Away begins. Keep away from the water.',
          'For the Strife and Peril story encounter, swap to the other target as the current one builds Intensity. On Liu Flameheart, step between the fire waves and give the tank room to reposition.',
          'At Sha of Doubt, handle the Figments quickly. Agree on where to group before they appear, so damage can reach them together.',
        ],
        links: [['Temple of the Jade Serpent floor map', instance('temple-of-the-jade-serpent')]],
      },
      {
        heading: 'Rehearse Gate of the Setting Sun',
        steps: [
          'Reach the wall entrance from the Vale and check the 25 enemy requirement before starting.',
          'Move Sabotage away from the party at Kip’tilak. Keep out of the cross-shaped chain explosions. During Ga’dok’s Strafing Run, move to the clear half of the platform and be ready to heal Prey Time.',
          'Move Ri’mok away from his pools. On Raigonn, assign damage dealers to the launchers for the weak spot while the remaining players handle adds.',
        ],
        links: [['Gate of the Setting Sun floor map', instance('gate-of-the-setting-sun')], ['Vale of Eternal Blossoms map', zone('vale-of-eternal-blossoms')]],
      },
      {
        heading: 'Turn a clean clear into a faster run',
        paragraphs: [
          'Record time, enemy count and deaths after each boss. Rehearse the slowest stretch first and change one pull or cooldown assignment on the next run. Gold unlocks a teleport for the dungeon. For faster runs, check the current Platinum and Diamond thresholds in the Challenges tab. Season 3 rewards Diamond clears with the Celestial Ox transformation mount.',
        ],
      },
    ],
    related: ['dungeons', 'classes', 'proving-grounds', 'professions'],
  },
  {
    slug: 'timeless-isle',
    title: 'Timeless Isle guide for Pandaria Classic',
    summary: 'Reach the island from the Vale, collect catch-up armor, and plan your Celestial Court, Shaohao and Ordos runs.',
    updated: '2026-12-12',
    art: art('emperor-shaohao', 'Emperor Shaohao, whose reputation rewards are sold at the Celestial Court'),
    quickStart: [
      'At level 90, follow A Flash of Bronze from your faction’s shrine in the Vale to Chromie.',
      'Take Journey to the Timeless Isle and use the provided teleport item. Learn your faction’s island flight point.',
      'Start with lowland chests, then choose a Celestial Court group, cloak objectives or a Shaohao farm.',
    ],
    sections: [
      {
        heading: 'Reach the island and set a return route',
        paragraphs: [
          'Find Chromie outside the Seat of Knowledge above Mogu’shan Palace. The introductory teleport is the quickest first trip. You can also reach the island from the southeastern Jade Forest coast. Temporal Anomaly prevents normal flight on the island, so land on a beach before exploring inland.',
          'Get the flight point at your faction’s landing camp, then ride to the Celestial Court. Turn in the introduction and collect the objectives you intend to finish in this visit. Wrathion’s final chapter eventually sends you here, but you can open the island and collect armor at level 90 before starting his quest line.',
        ],
        links: [['Timeless Isle map', zone('timeless-isle')], ['Find the shrines and Seat of Knowledge in the Vale', zone('vale-of-eternal-blossoms')], ['Wrathion’s final cloak chapter', guide('legendary-cloak') + '#finish-the-cloak-on-the-timeless-isle']],
      },
      {
        heading: 'Collect armor on a first lap',
        steps: [
          'From your landing camp, visit the Celestial Court and explore the lower slopes and paths around its west and south approaches. Open visible chests and take nearby rares when another player is ready to help.',
          'Put the lowest pieces on your character sheet in order. Save matching armor tokens for those slots and pick your loot specialization before opening them. Mail unopened account-bound tokens to an alt first if that character needs them more.',
          'Use ordinary armor tokens for item level 496 gear. For item level 535, use a Burden of Eternity on an eligible unopened token and then open it. Spend your first Burden on a weak armor slot you expect to keep. The tooltips tell you which tokens accept it.',
          'Leave the higher Ordon routes until you can handle elites or have a group. If you are repeatedly dying to one camp, do the rest of the lowland loop and queue a Celestial Dungeon for remaining upgrades.',
        ],
        links: [['Compare Timeless and Celestial gear sources', guide('gearing')], ['What to run for August Stone Clusters', guide('dungeons')]],
      },
      {
        heading: 'Choose what to do at the Celestial Court',
        table: {
          caption: 'Timeless Isle rewards by activity',
          columns: ['Goal', 'Where to start', 'How to avoid a wasted trip'],
          rows: [
            ['Catch-up gear', 'Chests and rares around the lowlands, Mistweaver Ai at the court', 'Use free armor tokens first. Preview weapons and trinkets at the vendor before committing coins.'],
            ['Shaohao reputation', 'Ordon Yaungol and Mistweaver Ku on the east side of the court', 'Group for elite packs and allow for both reputation and the coin price. The Heavenly Golden Cloud Serpent costs 100,000 coins at Exalted.'],
            ['Weekly world-boss loot', 'Chi-Ji, Yu’lon, Niuzao and Xuen at the Celestial Court', 'They share the Celestial loot lockout. If you are on The Emperor’s Way, you still need a kill of each boss for quest credit.'],
            ['Ordos', 'Ordon Sanctuary, in the high northern part of the island', 'Earn the Legendary Cloak on one character to unlock access account-wide. Check your access before joining a group.'],
            ['Pet tournament', 'Master Li near the court', 'Bring at least 15 level-25 pets to enter. Plan teams for the whole tournament, since normal healing and revives are unavailable inside.'],
          ],
        },
        links: [['Faction rewards across Pandaria', guide('reputation')], ['Plan pet teams and counters', guide('pet-battles')]],
      },
      {
        heading: 'Use the eastern route for coins and cloak progress',
        paragraphs: [
          'If you are doing Secrets of the Timeless Isle, accept it before opening a long stretch of chests. Daily and weekly quests, ordinary mobs, treasures and rare events all contribute coins. Gulp Frogs near the southeastern Firewalker Ruins are a group option. Keep an eye on Gulp Frog Toxin and stop the next pull before it stacks to ten.',
          'For The Emperor’s Way, record all four Celestial kills separately. Have one person call movement while the tank keeps each encounter faced away from the group. If you only came for weekly loot, check your lockout before waiting through another rotation.',
        ],
        links: [['Finish The Emperor’s Way', guide('legendary-cloak') + '#finish-the-cloak-on-the-timeless-isle'], ['Timeless Isle map', zone('timeless-isle')]],
      },
    ],
    related: ['gearing', 'legendary-cloak', 'reputation', 'pet-battles'],
  },
  {
    slug: 'legendary-cloak',
    title: 'Legendary Cloak quest guide for Pandaria Classic',
    summary: 'Follow Wrathion from the Tavern in the Mists through the five chapters, the Celestial trials and the final Timeless Isle upgrade.',
    updated: '2026-12-12',
    art: art('wrathion', 'Wrathion, the Black Prince, begins the Legendary Cloak quest line'),
    quickStart: [
      'Find Wrathion upstairs in the Tavern in the Mists in the Veiled Stair and accept A Legend in the Making.',
      'Keep the active chapter quests in your log when you run Celestial Dungeons or raids. Spend August Stone Clusters on missing objectives after checking your drops.',
      'Save the item level 600 Epic cloak from Celestial Blessings. You will use it for the final upgrade.',
    ],
    sections: [
      {
        heading: 'Chapters I and II in the Veiled Stair and Krasarang',
        steps: [
          'Accept Trial of the Black Prince and The Strength of One’s Foes. Reach Honored with the Black Prince and collect 10 Sigils of Power and 10 Sigils of Wisdom. Start with eligible level 90 mogu or mantid and use Celestial Dungeon end bosses, early raids or the shrine’s Celestial exchange for the sigils.',
          'Complete Fear Itself at Sha of Fear in Terrace of Endless Spring, or When in Doubt at the Sha of Doubt on Celestial difficulty in Temple of the Jade Serpent. Meet Wrathion on Mason’s Folly to choose your Sha-Touched gem.',
          'Follow Meet the Scout to Krasarang. Alliance open Lion’s Landing and Horde open Domination Point. Return to Wrathion, then earn 1,600 Valor for A Test of Valor and reach Revered with the Black Prince for The Prince’s Pursuit.',
          'Complete A Change of Command against the opposing commander with help if needed. Complete a match in both Temple of Kotmogu and Silvershard Mines for the battleground quest. Return to Wrathion for the Eye of the Black Prince.',
        ],
        links: [['Tavern in the Mists and Mason’s Folly on the Veiled Stair map', zone('the-veiled-stair')], ['Temple of the Jade Serpent floor map', instance('temple-of-the-jade-serpent')], ['Krasarang Wilds map', zone('krasarang-wilds')]],
      },
      {
        heading: 'Chapter III on the Isle of Thunder',
        steps: [
          'Follow Thunder Calls from your shrine to Shado-Pan Garrison. Start your faction’s solo scenarios through Jaina Proudmoore for Alliance or Lor’themar Theron for Horde. Finish the early scenarios so the Thunder Forge becomes available. Continue through The Fall of Shan Bu to reach Nalak’s courtyard.',
          'Work toward Exalted with the Black Prince while you are on the isle. For Secrets of the First Empire, collect 20 Secrets of the Empire and 40 Trillium Bars. Check Throne of Thunder, eligible Siege of Orgrimmar bosses, and Celestial Dungeon end bosses for the Secrets. Sendala the Timeless sells Secrets for August Stone Clusters.',
          'Finish The Thunder Forge and use Wrathion’s lance on Nalak for Spirit of the Storm Lord. The objective is to survive long enough to siphon the power. Choose your Legendary meta gem at Mason’s Folly.',
          'Accept Echoes of the Titans and gather 12 Titan Runestones. Then obtain the Heart of the Thunder King from Lei Shen or the Celestial exchange. Accept the next quest before starting another run.',
        ],
        links: [['Isle of Thunder map', zone('isle-of-thunder')], ['Throne of Thunder raid map', instance('throne-of-thunder')], ['Celestial Dungeon currency and queues', guide('dungeons')]],
      },
      {
        heading: 'Chapter IV Celestial Blessings by role',
        paragraphs: [
          'Pick up A Reckoning from Wrathion in the Veiled Stair. Celestial Blessings asks you to speak to all four Celestials at their temples. Complete a single trial for the role you can use best, then finish the remaining temple visits. Keep your selected Epic cloak.',
        ],
        table: {
          caption: 'Where to take your Celestial Blessings trial',
          columns: ['Role', 'Temple', 'What to practice'],
          rows: [
            ['Melee damage', 'White Tiger in Kun-Lai Summit', 'Stay behind Wrathion for Blindside. Step out of Crumbling Arc, then return quickly.'],
            ['Ranged damage', 'Jade Serpent in the Jade Forest', 'Keep room to kite Neltharion’s Tears and clear the illusion copies quickly.'],
            ['Healer', 'Red Crane in Krasarang Wilds', 'Keep Wrathion alive and intercept the elemental missiles when they target him.'],
            ['Tank', 'Niuzao in Townlong Steppes', 'Control the encounter away from Wrathion and use taunt or control for Eyes of the Destroyer.'],
          ],
        },
        links: [['Kun-Lai Summit map', zone('kun-lai-summit')], ['The Jade Forest map', zone('the-jade-forest')], ['Townlong Steppes map', zone('townlong-steppes')]],
      },
      {
        heading: 'Finish the cloak on the Timeless Isle',
        steps: [
          'Return to the tavern and take A Timeless Discovery. On the island, accept both Secrets of the Timeless Isle and The Emperor’s Way.',
          'Gather 5,000 Timeless Coins and defeat all four August Celestials in the Celestial Court. The four quest kills are separate from their shared weekly loot lockout.',
          'Follow A Pandaren Legend to Wrathion at the Seat of Knowledge in the Vale. Use the Timeless Essence of the Black Dragonflight on the Epic cloak from Chapter IV. The Legendary upgrade unlocks Ordos access account-wide.',
          'Defeat Garrosh in Siege of Orgrimmar for Wrathion’s final story objective after upgrading the cloak. If you switch roles later, check the Blacktalon Quartermaster in the Veiled Stair for additional Epic cloak variants and upgrade essence.',
        ],
        links: [['Timeless Isle first route and world bosses', guide('timeless-isle')], ['Seat of Knowledge in the Vale', zone('vale-of-eternal-blossoms')], ['Siege of Orgrimmar raid guide', guide('raids')]],
      },
    ],
    related: ['gearing', 'timeless-isle', 'dungeons', 'raids'],
  },
  {
    slug: 'proving-grounds',
    title: 'Pandaria Classic Proving Grounds guide',
    summary: 'Find Trial Master Rotun, rehearse tank, healer and damage mechanics, and progress from Bronze to Endless.',
    updated: '2026-12-12',
    art: { src: '/src/audio-tours/titles/raid-mogushan-vaults.webp', caption: 'Mogu’shan Vaults in Kun-Lai Summit, the same zone as the Temple of the White Tiger', credit: 'WoWCosmos Original Art' },
    quickStart: [
      'At level 90, travel to the Temple of the White Tiger or ask a class trainer to enter the Proving Grounds.',
      'Choose the specialization you want to practice and bind your interrupt, dispel, taunt or defensive as appropriate.',
      'Start Bronze with Trial Master Rotun and note which mechanic or cooldown cost you the attempt.',
    ],
    sections: [
      {
        heading: 'Find Trial Master Rotun and choose a difficulty',
        paragraphs: [
          'Trial Master Rotun is inside the Temple of the White Tiger in northeast Kun-Lai Summit at roughly 69, 45. A class trainer can also send you into the instance. Speak with Rotun inside to select a role and start a challenge. Speak with him again if you want to end a trial early.',
          'The arena scales stronger gear down to item level 463 and disables set bonuses and Legendary Cloak effects. Prepare your action bars and bring food and a flask if useful. Health, mana and cooldowns reset when you start a trial. Waves run continuously once the timer begins.',
        ],
        table: {
          caption: 'Trial progression for each role',
          columns: ['Difficulty', 'Length', 'What to practice'],
          rows: [
            ['Bronze', '5 waves', 'Learn spawn positions and use your core role buttons cleanly.'],
            ['Silver', '8 waves', 'Stop priority casts and plan a cooldown for the first difficult overlap.'],
            ['Gold', '10 waves', 'Save resources on simple waves and assign cooldowns to late waves before you start.'],
            ['Endless', '10-wave rotation, 60 seconds per wave', 'After Gold, repeat increasingly difficult waves. Reach the wave-30 achievement for your role’s title.'],
          ],
        },
        links: [['Kun-Lai Summit map', zone('kun-lai-summit')], ['Compare class roles and specializations', guide('classes')]],
      },
      {
        heading: 'Damage trials and priority targets',
        steps: [
          'Kill every target before time expires. Turn your next keybind decision into a priority list. Stop Heal Illusion on Mystics, then move around a Guardian’s Defend instead of attacking its shield.',
          'Lead Amber-Weaver globules into enemy packs when you can do so without taking the hit yourself. Treat Banshee spawns as immediate swaps, even if your current target is nearly dead.',
          'Save burst for the exposed period on a Sha. Use the shielded time to clean up other enemies, build resources and position. The Berserking pickups can be saved for a later wave if you can finish this one comfortably.',
        ],
        links: [['Practice priority targets in a five-player dungeon', guide('dungeons')]],
      },
      {
        heading: 'Tank trials and recovering lost enemies',
        paragraphs: [
          'Protect your NPC healer. Meet new enemies as they spawn, use a taunt on stragglers and position so a Wind-Guard knockback still leaves you between enemies and your healer. When a Conqueror enrages, have active mitigation or a defensive already running and move out of its Slam.',
          'Where a Flamecaller creates lava, move enemy packs through it while keeping your own character out of the hazard. If an Ambusher runs for the healer while you are repositioning, recover the Ambusher before bringing the rest of the pull across.',
        ],
      },
      {
        heading: 'Healing trials and damage spikes',
        bullets: [
          'Set up party frames for the four NPC allies. Oto tanks. One party death ends the attempt, so watch the entire group for debuffs.',
          'Dispel Aqua Bomb promptly and interrupt Hive-Singer’s Sonic Blast when your specialization can. Heal a target hit by Tunneler’s Chomp above 90% health to remove the bleed.',
          'Save a strong cooldown for overlapping group damage and tank pressure. Refill mana with your least expensive healing choices during quieter stretches instead of using the same costly heal on every target.',
        ],
        links: [['Take the next step into Challenge Mode dungeons', guide('challenge-modes')]],
      },
    ],
    related: ['classes', 'dungeons', 'scenarios', 'challenge-modes'],
  },
];
