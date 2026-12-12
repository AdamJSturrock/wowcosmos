import { tourArt, link, objective } from './fields.js';

const fight = (title, objective, steps, tip) => ({
  title, objective, steps, ...(tip ? { tip } : {}),
});

const encounterIn = raid => (id, title, objective, steps, tip) => ({
  ...fight(title, objective, steps, tip),
  links: [link('View encounter in the Atlas', `/atlas/retail/${raid}/#instance-encounter-${id}`)],
});

const ulduar = encounterIn('ulduar');
const icecrown = encounterIn('icecrown-citadel');
const amirdrassil = encounterIn('amirdrassil-the-dreams-hope');
const nerubAr = encounterIn('nerub-ar-palace');
const venomousAbyss = encounterIn('the-venomous-abyss');

export const raidAchievements = [
  {
    id: 12401,
    slug: 'glory-of-the-ulduar-raider',
    expansion: 'Wrath of the Lich King',
    location: 'Ulduar',
    name: 'Glory of the Ulduar Raider',
    description: 'Complete thirteen Ulduar encounter challenges to earn two proto-drakes.',
    categoryId: 'dungeons-raids',
    points: 25,
    icon: tourArt('ulduar'),
    featured: true,
    objectives: [
      'Orbit-uary', 'Stokin’ the Furnace', 'Iron Dwarf, Medium Rare', 'Heartbreaker', 'I Choose You, Steelbreaker',
      'Disarmed', 'Crazy Cat Lady', 'I Could Say That This Cache Was Rare', 'Lose Your Illusion',
      'Knock, Knock, Knock on Wood', 'Firefighter', 'I Love the Smell of Saronite in the Morning',
      objective('One Light in the Darkness', 12387),
    ],
    reward: 'Rusted Proto-Drake and Ironbound Proto-Drake',
    requirements: [
      { label: 'Raid mode', value: 'Standard Retail Ulduar' },
      { label: 'Hard modes', value: 'Triggered by each encounter’s setup' },
      { label: 'Before entering', value: 'Remove passive damage effects if they could kill a boss or a required add early' },
    ],
    guide: [
      'Enter Ulduar in northern Storm Peaks. Standard Retail Ulduar uses a single raid version. Choose hard modes inside the raid by meeting each encounter’s condition.',
      'Track the relevant criterion before pulling. If you miss a condition, reset before the kill so you can try again in the same lockout.',
    ],
    walkthrough: [
      ulduar(1637, 'Flame Leviathan', 'Orbit-uary', [
        'At the entrance, speak to the Lore Keeper of Norgannon to activate the orbital defenses.',
        'Drive through the courtyard with all four orbital towers intact. Defeat Flame Leviathan while the four towers are still active.',
      ]),
      ulduar(1638, 'Ignis the Furnace Master', 'Stokin’ the Furnace', [
        'Pull Ignis when everyone is ready and kill him within four minutes. Use offensive cooldowns immediately for the speed kill.',
      ]),
      ulduar(1639, 'Razorscale', 'Iron Dwarf, Medium Rare', [
        'Start with the Expedition Commander and let Dark Rune Guardians accumulate. Group them near the landing spot and keep them alive until the harpoons are ready.',
        'Fire the repaired harpoons to bring Razorscale down. Stand so her Flame Breath passes through the Guardians. Repeat as needed until her breath has killed 25 Guardians.',
      ], 'Watchers and Sentinels do not count. Keep Razorscale alive until the criterion is complete.'),
      ulduar(1640, 'XT-002 Deconstructor', 'Heartbreaker', [
        'Bring XT-002 to the first exposed-heart phase with controlled damage. Switch to the targetable heart and destroy it before it retracts.',
        'XT-002 heals and enters hard mode after the heart is destroyed. Defeat him in that mode.',
      ]),
      ulduar(1641, 'Assembly of Iron', 'I Choose You, Steelbreaker', [
        'Mark Steelbreaker as the last target. Kill Stormcaller Brundir and Runemaster Molgeim first, keeping cleave away from Steelbreaker.',
        'Finish Steelbreaker after both other Council members are dead.',
      ]),
      ulduar(1642, 'Kologarn', 'Disarmed', [
        'Target the arms individually and start the final burn once the group can kill both arms and the body within 12 seconds.',
        'Destroy both arms, then immediately finish Kologarn.',
      ], 'Arm deaths damage the body. Keep enough boss health to finish the arm sequence before he dies.'),
      ulduar(1643, 'Auriaya', 'Crazy Cat Lady', [
        'Focus Auriaya and leave the Sanctum Sentries she starts with alive. Keep area effects and pet cleave away from the sentries.',
      ]),
      ulduar(1644, 'Hodir', 'I Could Say That This Cache Was Rare', [
        'Prepare for an immediate burn before engaging Hodir. Defeat him before he shatters the Rare Cache of Winter.',
        'If the rare cache breaks, reset before finishing Hodir.',
      ]),
      ulduar(1645, 'Thorim', 'Lose Your Illusion', [
        'Complete the opening arena wave and reach Thorim through the gauntlet quickly enough that Sif stays beside him.',
        'Start the final phase and defeat Thorim while Sif is still present. If Sif has left, restart before the kill.',
      ]),
      ulduar(1646, 'Freya', 'Knock, Knock, Knock on Wood', [
        'Leave Elder Brightleaf, Elder Ironbranch, and Elder Stonebark alive. Clear only the trash needed to reach Freya safely.',
        'Pull Freya with all three elders up and defeat her.',
      ], 'An elder killed before the pull removes the chance to earn the three-elder criterion on that lockout.'),
      ulduar(1647, 'Mimiron', 'Firefighter', [
        'Press the large red button behind Mimiron to start his emergency mode before fighting normally.',
        'Clear all phases while moving through the spreading fires. Finish before the self-destruct timer runs out.',
      ]),
      ulduar(1648, 'General Vezax', 'I Love the Smell of Saronite in the Morning', [
        'Hold damage on Vezax and leave each Saronite Vapor intact. Let six accumulate and merge into the Saronite Animus.',
        'Kill the Animus first, then switch back to Vezax and finish the encounter.',
      ]),
      ulduar(1649, 'Yogg-Saron', 'One Light in the Darkness', [
        'After clearing the Keeper encounters, recruit at most one Keeper in the Observation Ring before entering Yogg-Saron’s room.',
        'Defeat Yogg-Saron with that setup. Choose zero Keepers if you also want a chance at Mimiron’s Head.',
      ]),
    ],
    links: [
      link('Ulduar raid map', '/atlas/retail/ulduar/'),
      link('The Storm Peaks map', '/wrath-of-the-lich-king/northrend/the-storm-peaks/'),
      link('Ulduar audio tour', '/tours/raid-ulduar/'),
      link('Mimiron’s Head mount guide', '/items/mimirons-head/'),
    ],
    relatedIds: [12387, 4603, 19349],
  },
  {
    id: 12387,
    slug: 'one-light-in-the-darkness',
    expansion: 'Wrath of the Lich King',
    location: 'Ulduar',
    name: 'One Light in the Darkness',
    description: 'Take down Yogg-Saron with no more than one Keeper helping in the final encounter.',
    categoryId: 'dungeons-raids',
    points: 10,
    icon: tourArt('yogg-saron'),
    objectives: ['Ask no more than one Keeper to help against Yogg-Saron.', 'Defeat Yogg-Saron in Ulduar.'],
    requirements: [
      { label: 'Raid mode', value: 'Standard Retail Ulduar' },
      { label: 'Keeper assistance', value: 'Zero or one Keeper' },
      { label: 'Lockout', value: 'Decide on Keeper assistance before the first pull' },
    ],
    guide: [
      'Defeating Hodir, Freya, Thorim, or Mimiron during the clear does not recruit them for Yogg-Saron. Accepting their help in the Observation Ring is the step that counts.',
    ],
    walkthrough: [
      fight('Observation Ring', 'Choose zero or one Keeper', [
        'For a zero-Keeper attempt, walk past all friendly Keepers. For one Keeper, speak to only the one you intend to bring.',
        'Make the decision before entering Yogg-Saron’s prison. If the group recruited too many Keepers, leave the boss alive and wait for a soft reset with the instance empty. Check the Keeper setup again before pulling.',
      ], 'A zero-Keeper kill also meets the Keeper condition for a chance at Mimiron’s Head.'),
      fight('Sara and the brain', 'Open the way to Yogg-Saron', [
        'In the opening phase, kill Guardians close to Sara so their Shadow Nova damages her.',
        'When the brain portals open, enter one, defeat the illusion-room targets, and damage the exposed brain. Leave through the exit portal before Induce Madness finishes.',
      ]),
      ulduar(1649, 'Yogg-Saron', 'Finish before losing your sanity', [
        'Turn away from Lunatic Gaze and finish the exposed boss once the brain phase ends.',
        'Check One Light in the Darkness after the kill. If you tracked the Ulduar meta, verify that its Yogg-Saron criterion also ticked.',
      ]),
    ],
    links: [
      link('Ulduar raid map', '/atlas/retail/ulduar/'),
      link('Mimiron’s Head mount guide', '/items/mimirons-head/'),
      link('Yogg-Saron 3D model', '/models/yogg-saron/'),
    ],
    relatedIds: [12401, 4603],
  },
  {
    id: 4603,
    slug: 'glory-of-the-icecrown-raider-25-player',
    expansion: 'Wrath of the Lich King',
    location: 'Icecrown Citadel',
    name: 'Glory of the Icecrown Raider (25 player)',
    description: 'Finish the 25-player Icecrown Citadel raid achievements to earn the Icebound Frostbrood Vanquisher.',
    categoryId: 'dungeons-raids',
    points: 25,
    icon: tourArt('icecrown-citadel'),
    objectives: [
      'Heroic: Storming the Citadel (25 player)', 'Heroic: The Plagueworks (25 player)',
      'Heroic: The Crimson Hall (25 player)', 'Heroic: The Frostwing Halls (25 player)',
      'Boned (25 player)', 'Full House (25 player)', 'I’m on a Boat (25 player)', 'I’ve Gone and Made a Mess (25 player)',
      'Dances with Oozes (25 player)', 'Flu Shot Shortage (25 player)', 'Nausea, Heartburn, Indigestion… (25 player)',
      'The Orb Whisperer (25 player)', 'Once Bitten, Twice Shy (25 player)', 'Portal Jockey (25 player)',
      'All You Can Eat (25 player)', 'Been Waiting a Long Time for This (25 player)', 'Neck-Deep in Vile (25 player)',
    ],
    reward: 'Icebound Frostbrood Vanquisher',
    requirements: [
      { label: 'Legacy raid size', value: '25-player' },
      { label: 'Difficulty', value: 'Heroic for the four wing clears' },
      { label: 'Bring', value: 'A targeted healer and partners for the bite and plague mechanics' },
      { label: 'Lockouts', value: 'Plan two Blood-Queen kills for the two bite outcomes' },
    ],
    guide: [
      'Set the legacy raid size to 25 players and select Heroic before entering Icecrown Citadel. The four wing checks require Heroic, and the individual criteria use the 25-player versions.',
      'Keep single-target and low-damage tools ready. Several encounters require waiting for adds or phase mechanics, even if you can defeat the boss immediately.',
    ],
    walkthrough: [
      fight('Lower Spire on Heroic', 'Heroic: Storming the Citadel (25 player)', [
        'Clear Marrowgar, Deathwhisper, the Gunship Battle, and Saurfang on 25-player Heroic.',
      ]),
      icecrown(1624, 'Lord Marrowgar', 'Boned (25 player)', [
        'Free anyone caught by Bone Spike Graveyard in under eight seconds. If you can defeat Marrowgar before he casts it, the impale condition stays clear.',
      ]),
      icecrown(1625, 'Lady Deathwhisper', 'Full House (25 player)', [
        'Keep cultists alive while Deathwhisper’s mana barrier is up. Wait for a regular Fanatic and Adherent, a Reanimated Fanatic and Adherent, and a Deformed Fanatic to be alive at the same time.',
        'Confirm the five distinct types, break the barrier if needed, and finish Deathwhisper with single-target damage.',
      ], 'Use a weak attack against the barrier and keep cleave away from the cultists.'),
      icecrown(1626, 'Gunship Battle', 'I’m on a Boat (25 player)', [
        'Get a rocket pack and assign fresh boarders for each enemy mage. Each player can visit the enemy ship only once.',
        'Use the cannons to finish the opposing ship. When a freezing mage stops the cannons, send a player who has yet to board.',
      ]),
      icecrown(1628, 'Deathbringer Saurfang', 'I’ve Gone and Made a Mess (25 player)', [
        'Defeat Saurfang before his fifth Mark of the Fallen Champion. If the boss lives long enough for Blood Beasts, control them to slow his Blood Power gain.',
      ]),
      fight('Plagueworks on Heroic', 'Heroic: The Plagueworks (25 player)', [
        'Clear Festergut, Rotface, and Professor Putricide on 25-player Heroic.',
      ]),
      icecrown(1629, 'Festergut', 'Flu Shot Shortage (25 player)', [
        'Finish before any player reaches three stacks of Inoculated. Spread Gas Spore targets away from the group if the fight lasts long enough for spores.',
      ]),
      icecrown(1630, 'Rotface', 'Dances with Oozes (25 player)', [
        'Defeat Rotface before a Big Ooze finishes casting Unstable Ooze Explosion. Separate infected players so their Little Oozes do not combine into a fully charged Big Ooze.',
      ]),
      icecrown(1631, 'Professor Putricide', 'Nausea, Heartburn, Indigestion… (25 player)', [
        'Defeat Putricide without a transformed Abomination using Regurgitated Ooze. A quick kill can skip the transformation entirely.',
      ]),
      fight('Crimson Hall on Heroic', 'Heroic: The Crimson Hall (25 player)', [
        'Clear the Blood Prince Council and Blood-Queen Lana’thel on 25-player Heroic.',
      ]),
      icecrown(1632, 'Blood Prince Council', 'The Orb Whisperer (25 player)', [
        'Keep every incoming spell hit to 25,000 damage or less. Kill the active Prince when it is safe and use Dark Nuclei on Keleseth’s tank if the fight lasts.',
      ]),
      icecrown(1633, 'Blood-Queen Lana’thel', 'Once Bitten, Twice Shy (25 player)', [
        'For the vampire kill, have a partner hold the boss while you arrange to receive Essence of the Blood Queen before finishing her.',
        'On another lockout, defeat her without receiving Essence of the Blood Queen. Track the two checkboxes separately.',
      ]),
      fight('Frostwing Halls on Heroic', 'Heroic: The Frostwing Halls (25 player)', [
        'Heal Valithria Dreamwalker to full and defeat Sindragosa on 25-player Heroic.',
      ]),
      icecrown(1634, 'Valithria Dreamwalker', 'Portal Jockey (25 player)', [
        'Bring a character who can directly heal Valithria. If she summons portals, have players take every portal from that set before pushing her to full health.',
        'With sufficient healing, reach full health before the first portal set appears.',
      ]),
      icecrown(1635, 'Sindragosa', 'All You Can Eat (25 player)', [
        'Finish Sindragosa before anyone exceeds five stacks of Mystic Buffet. During her last phase, break line of sight using an Ice Tomb to let stacks expire.',
      ]),
      icecrown(1636, 'The Lich King — phase one', 'Been Waiting a Long Time for This (25 player)', [
        'Bring a partner if Necrotic Plague is not appearing during a solo attempt. Keep the boss above 70% and leave his adds alive while the disease spreads.',
        'Bring the infected player near the add pack and dispel the disease there so it jumps. Let the disease build to 30 stacks before pushing the boss.',
      ], 'Read Necrotic Plague on its host. Track the disease stacks separately from the boss’s Plague Siphon.'),
      icecrown(1636, 'The Lich King — Vile Spirits', 'Neck-Deep in Vile (25 player)', [
        'When Vile Spirits appear in the last phase, kill every spawned spirit before it can reach a player and explode. Save ranged burst for the air spawns.',
        'Finish the Lich King once any active Vile Spirits are dead.',
      ]),
    ],
    links: [
      link('Icecrown Citadel raid map', '/atlas/retail/icecrown-citadel/'),
      link('Icecrown Citadel audio tour', '/tours/raid-icecrown-citadel/'),
      link('Invincible’s Reins mount guide', '/items/invincibles-reins/'),
    ],
    relatedIds: [12401, 45, 945],
  },
  {
    id: 19349,
    slug: 'glory-of-the-dream-raider',
    expansion: 'Dragonflight',
    location: 'Amirdrassil, the Dream’s Hope',
    name: 'Glory of the Dream Raider',
    description: 'Clear nine Amirdrassil encounter challenges for the Shadow Dusk Dreamsaber.',
    categoryId: 'dungeons-raids',
    points: 25,
    icon: tourArt('amirdrassil'),
    objectives: [
      'Meaner Pastures', 'Swog Champion', 'Don’t Let the Doe Hit You On The Way Out',
      'Haven’t We Done This Before?', 'Memories of Teldrassil', 'Cruelty Free',
      'Ducks In A Row', 'A Dream Within a Dream', objective('Whelp, I’m Lost', 19393),
    ],
    reward: 'Shadow Dusk Dreamsaber',
    requirements: [
      { label: 'Difficulty', value: 'Normal or higher' },
      { label: 'Group', value: 'Organized raid with six whelp rescuers and healing for Fyrakk’s spirits' },
      { label: 'Before entering', value: 'Assign prop carriers, rescuers, and a caller for personal credit' },
    ],
    guide: [
      'Use Normal and pause for encounter setup. Some challenges require collecting props before the pull. Keep a healer available for Larodar and Fyrakk, and hold damage until each objective registers.',
    ],
    walkthrough: [
      amirdrassil(2564, 'Gnarlroot', 'Meaner Pastures', [
        'During the root intermission, use the fire from Splintering Charcoal to burn all eight blue Harmless Blossoms around the arena before breaking the last normal root.',
        'Clear any remaining roots after the flowers are done, then finish Gnarlroot.',
      ]),
      amirdrassil(2554, 'Igira the Cruel', 'Cruelty Free', [
        'Locate the three large pots around the arena before pulling. During Blistering Spear, place a spear on each pot to free the creature inside.',
        'Break out any pinned player and use later spear sets for pots you missed. Kill Igira after all three creatures are freed.',
      ]),
      amirdrassil(2557, 'Volcoross', 'Swog Champion', [
        'Pick up the horn beside the approach stairs and use it during the fight. Bring the Sizzling Swoggers to Volcoross so the boss can eat them.',
        'Watch the boss’s count. Let Volcoross eat at least 30 before dealing finishing damage.',
      ]),
      amirdrassil(2555, 'Council of Dreams', 'Ducks In A Row', [
        'Find Sergeant Quackers on the left ledge. Gather underneath and arrange for the raid to be transformed into ducks so Quackers will join the fight.',
        'Confirm Quackers has joined the encounter before killing the Council. If a transformation round misses players, keep the bosses alive for another chance.',
      ]),
      amirdrassil(2553, 'Larodar, Keeper of the Flame', 'Don’t Let the Doe Hit You On The Way Out', [
        'Heal the injured doe on the approach and guide it into the encounter. Keep it clear of boss fire.',
        'Use the fight’s cleansing mechanic to remove 70 stacks from the doe. Confirm the count and keep it alive through the kill.',
      ]),
      amirdrassil(2556, 'Nymue, Weaver of the Cycle', 'A Dream Within a Dream', [
        'Use /sleep during the encounter to enter the dream and collect five butterflies as a group. Plan several collectors so incoming damage does not stall the search.',
        'Kill the moth that appears after the fifth butterfly, then finish Nymue.',
      ]),
      amirdrassil(2563, 'Smolderon', 'Haven’t We Done This Before?', [
        'Have six volunteers collect the pool’s buff near the start of the instance before heading to Smolderon.',
        'Use the resulting extra action on the six runes around the inner edge of the arena. Assign one rune per carrier so all six are extinguished before the kill.',
      ]),
      amirdrassil(2565, 'Tindral Sageswift', 'Whelp, I’m Lost', [
        'Assign six different rescuers. During the two flight transitions, have each fly through a Lost Whelp in the branches.',
        'Keep all six carriers alive and confirm their rescue effects before killing Tindral.',
      ], 'Open Whelp, I’m Lost from the objective list for the full flight plan.'),
      amirdrassil(2519, 'Fyrakk the Blazing', 'Memories of Teldrassil', [
        'Collect six wisps before the pull. Look around the entrance area and the route between the Council of Dreams and Nymue.',
        'During Fyrakk’s spirit phase, heal and protect all six extra spirits until they reach the Heart of Amirdrassil.',
        'Check that all six made it before pushing the final phase.',
      ]),
    ],
    links: [
      link('Amirdrassil raid map', '/atlas/retail/amirdrassil-the-dreams-hope/'),
      link('The Emerald Dream map', '/dragonflight/emerald-dream-echo/emerald-dream/'),
      link('Amirdrassil audio tour', '/tours/raid-amirdrassil/'),
    ],
    relatedIds: [19393, 40232, 12401],
  },
  {
    id: 19393,
    slug: 'whelp-im-lost',
    expansion: 'Dragonflight',
    location: 'Amirdrassil, the Dream’s Hope',
    name: 'Whelp, I’m Lost',
    description: 'Rescue six lost whelps during Tindral Sageswift’s encounter in Amirdrassil.',
    categoryId: 'dungeons-raids',
    points: 10,
    icon: tourArt('boss-tindral-sageswift-seer-of-the-flame'),
    objectives: [
      'Enter Amirdrassil on Normal difficulty or higher.',
      'Rescue six Lost Whelps during Tindral Sageswift’s encounter.',
      'Defeat Tindral with the rescues still credited.',
    ],
    requirements: [
      { label: 'Difficulty', value: 'Normal or higher' },
      { label: 'Group', value: 'Six distinct rescuers within the raid' },
      { label: 'Credit', value: 'Six whelp carriers with their rescue effects intact at the kill' },
    ],
    guide: [
      'The whelps are in the branches between platforms. Assign six separate rescuers before the pull and have each call their pickup so another player can cover any missed area.',
    ],
    walkthrough: [
      amirdrassil(2565, 'Before takeoff', 'Assign six rescuers', [
        'Give each rescuer a search area or a flight transition to prioritize. Agree on short calls for pickups and missed whelps.',
        'During the encounter, leave enough time to use both flight phases if the first one does not provide all six pickups.',
      ]),
      fight('During the flight phases', 'Collect the Lost Whelps', [
        'Fly high enough to search the branches. Fly through one Lost Whelp per carrier and call the pickup once Rescued Whelp appears.',
        'Use the second transition to make up missing pickups. Keep the confirmed carriers focused on survival.',
      ]),
      fight('Before finishing Tindral', 'Check the six rescue effects', [
        'Keep the carriers alive. A death can remove the rescue effect, so a previous pickup call alone is insufficient.',
        'Confirm six distinct carriers still have the effect before finishing Tindral. If credit is short after the last flight, reset while he is alive.',
      ]),
    ],
    links: [
      link('Amirdrassil raid map', '/atlas/retail/amirdrassil-the-dreams-hope/'),
      link('Amirdrassil audio tour', '/tours/raid-amirdrassil/'),
    ],
    relatedIds: [19349, 40232],
  },
  {
    id: 40232,
    slug: 'glory-of-the-nerub-ar-raider',
    expansion: 'The War Within',
    location: 'Nerub-ar Palace',
    name: 'Glory of the Nerub-ar Raider',
    description: 'Take a raid group through eight Nerub-ar Palace challenges to earn the Shadowed Swarmite.',
    categoryId: 'dungeons-raids',
    points: 25,
    icon: tourArt('queen-ansurek'),
    objectives: [
      'Slimy Yet Satisfying', 'You Can’t See Me', 'Sik Parry Bro', 'Cowabunga',
      'Would You Still /love Me if I Was a Worm…', 'Kill Streak', 'Love is in the Lair', 'Missed ’Em by That Much',
    ],
    reward: 'Shadowed Swarmite',
    requirements: [
      { label: 'Difficulty', value: 'Normal or higher' },
      { label: 'Group', value: 'Organized raid with full-group participation' },
      { label: 'Before entering', value: 'Assign item carriers and enable a way to track each player’s effects' },
    ],
    guide: [
      'Use Normal to leave room for mechanics. Assign a caller to confirm the raid-wide effects before each kill. Several challenges require items collected in the approach to the boss.',
      'Keep boss health high enough to complete the encounter condition. Reset before the kill when a challenge is lost.',
    ],
    walkthrough: [
      nerubAr(2607, 'Ulgrax the Devourer', 'Slimy Yet Satisfying', [
        'Find the Spider Silk Grub at the back of the arena. Assign a player to shepherd it away from the boss and begin the pull on the far side.',
        'Keep boss attacks and raid mechanics away from the grub until Ulgrax dies.',
      ], 'The grub cannot be healed. Reset if it dies.'),
      nerubAr(2611, 'The Bloodbound Horror', 'You Can’t See Me', [
        'Enter The Unseeming through Gruesome Disgorge and step on a Shifted Oozeling at the edge of the room to gain Slimed!',
        'After everyone has the effect, stack to spawn the Volatile Ooze. Kill the ooze before finishing the Horror.',
      ]),
      nerubAr(2599, 'Sikran', 'Sik Parry Bro', [
        'Collect the four weapons from the racks outside the arena. In combat, the first carriers face Sikran and use their extra action to acquire Riposte.',
        'Pick up each dropped weapon and rotate it to a player without Riposte. Call the kill when everyone has taken a turn.',
      ], 'Move the boss away from dropped weapons if the raid cannot see them under its feet.'),
      nerubAr(2609, 'Rasha’nan', 'Cowabunga', [
        'Place the Rolling Acid targets together to send the waves in a predictable direction. On every cast, each unmarked player takes one wave hit.',
        'Confirm Corrosion after each cast and use damage reduction that still lets the wave hit. Keep the same assignment until the boss dies.',
      ], 'An immunity can prevent the required credit.'),
      nerubAr(2612, 'Broodtwister Ovi’nax', 'Would You Still /love Me if I Was a Worm…', [
        'Collect the Mysterious Glowing Egg from the approach and bring it into the arena. Overlap two Experimental Dosage circles on the carrier at the same time.',
        'When the Disheartened Worm appears, every player targets it and uses /love. Have the caller confirm all players before finishing Ovi’nax.',
      ]),
      nerubAr(2601, 'Nexus-Princess Ky’veza', 'Kill Streak', [
        'Have a volunteer click the arena brazier to start Kill Streak. Plan which player will die to an encounter mechanic when the buff needs refreshing.',
        'Watch the active timer and have a backup volunteer ready around the intermission. Defeat Ky’veza with Kill Streak active.',
      ]),
      nerubAr(2608, 'The Silken Court', 'Love is in the Lair', [
        'Collect the Anub’arash Plushy and Takazj’s Favorite Candy from the Narthex. Give each gift to the matching boss before engaging.',
        'Confirm both have Bond of Friendship. Separate the bosses when possible, since standing together heals them.',
      ], 'After a wipe, return to the item locations and reapply both gifts before the next pull.'),
      nerubAr(2602, 'Queen Ansurek', 'Missed ’Em by That Much', [
        'In phase three, place the two Abyssal Conduits on opposite sides of Ansurek. Set one close to her and the other farther out to cross beneath her.',
        'Use an Abyssal Conduit to cross Frothing Gluttony for credit. Confirm the credit stacks match the raid size before finishing.',
      ]),
    ],
    links: [
      link('Nerub-ar Palace raid map', '/atlas/retail/nerub-ar-palace/'),
      link('Azj-Kahet map', '/the-war-within/khaz-algar/azj-kahet/'),
      link('Nerub-ar Palace audio tour', '/tours/raid-nerub-ar-palace/'),
    ],
    relatedIds: [63254, 19349, 40790],
  },
  {
    id: 63254,
    expansion: 'Midnight',
    location: 'The Venomous Abyss',
    slug: 'glory-of-the-venomous-raider',
    name: 'Glory of the Venomous Raider',
    description: 'Beat the eight boss challenges in the Venomous Abyss to earn the Crimson Venomfang mount.',
    categoryId: 'dungeons-raids',
    points: 25,
    icon: tourArt('boss-ulatek'),
    objectives: [
      'Well, Well, Little Sky — punt Kupamanduka into the well before defeating Nek’zali.',
      'Accidental Inclusion — bring Hoji into the Lost Explorers encounter.',
      'Jumping Through Hoops — pass through each ring created by Sszorak’s Raging Crosswinds.',
      'Is Venom Stasis A Joke To You? — each Sentinel restores more than half its maximum health through Vitriolic Stasis.',
      'Kept You Waiting Huh? — kill a Solidified Snake Venom before Vashnik.',
      'Taking a Bite out of Slime — feed Ithraz Crunchy Appetizer, Sumptuous Soup, Tasty Blob, and Jiggly Dessert in that order.',
      'Watch Out Behind You — finish the Coiled Altar with every player affected by Unnerving Fixation.',
      'No Egg Scramble — defeat Ula’tek while the Greasy Hatchling is still intact.',
    ],
    reward: 'Crimson Venomfang',
    requirements: [
      { label: 'Difficulty', value: 'Normal or higher' },
      { label: 'Group', value: 'Organized raid with displacement and crowd control for Vashnik' },
      { label: 'Before entering', value: 'Bring four slime carriers and plan an egg-catching rotation' },
    ],
    guide: [
      'Normal is the simplest setting for the eight challenges. Track the current objective before each pull, assign prop carriers by name, and agree to hold damage until the raid leader calls for the kill.',
      'If a required condition fails, reset while the boss is alive. After a kill, plan to retry on a fresh eligible lockout.',
    ],
    walkthrough: [
      venomousAbyss(2888, 'Nek’zali the Soulcoiler', 'Well, Well, Little Sky', [
        'Get Balm of Flies from the Forgotten Attendant near the entrance. Use it by Kupamanduka in the upper venom pool above the stairs, then pick the frog up and carry it into the boss room.',
        'During the fight, approach the frog when it faces the central Soulcoil Well. Check the blue direction arrow and interact to send it forward.',
        'Call the kill once Kupamanduka is visibly swimming in the central well.',
      ]),
      venomousAbyss(2894, 'The Lost Explorers', 'Accidental Inclusion', [
        'Cross the gap behind and to the right of the sarcophagus to collect the Fish Basket. Walk close to Hoji and let him follow the carrier into the arena.',
        'Start the encounter with Hoji inside. Dodge his frontal while defeating the Explorers.',
      ], 'Using the basket’s extra action after attracting Hoji makes him stop following.'),
      venomousAbyss(2871, 'Sszorak', 'Jumping Through Hoops', [
        'Light the Overwhelming Incense immediately inside the door on the left. Spread players around the room before the first Raging Crosswinds.',
        'Use the launch and slow fall from Crosswinds to pass through the airborne rings. Call each ring covered and repeat for every completed set until the boss dies.',
      ], 'If a ring is missed and the tracker turns red, reset before the kill.'),
      venomousAbyss(2874, 'Entombed Sentinels', 'Is Venom Stasis A Joke To You?', [
        'Keep one Sentinel near full health while taking the other low. When they join for Vitriolic Stasis, let the healthy Sentinel transfer health before finishing the intermission mechanic.',
        'Reverse targets on a later intermission. Hold the kill until the healing credited to each Sentinel exceeds half of its maximum health.',
      ], 'The healing can accumulate over several intermissions. Watch the achievement counter for cumulative healing.'),
      venomousAbyss(2882, 'Vashnik the Malignant', 'Kept You Waiting Huh?', [
        'Assign grips, knockbacks, and long crowd control before pulling. Save one Clotting Venom, one Shrouded Venom, and one Burning Venom across the Imbibe waves.',
        'Move the three colors together while keeping them alive. Release crowd control once they are stacked so the Solidified Snake Venom forms.',
        'Kill the formed add first, then finish Vashnik.',
      ], 'Stop cleaving when the raid calls for an add to be saved.'),
      venomousAbyss(2887, 'The Twin Fangs', 'Taking a Bite out of Slime', [
        'Assign four different players to collect one slime each. Look for Crunchy Appetizer on the mire island between the Explorers and Sszorak, Sumptuous Soup to the left after Nek’zali, Tasty Blob beside the stairs before Vashnik, and Jiggly Dessert on a right-hand ledge in the Pit of Fangs.',
        'During Ravenous Feast, send carriers into the soak one at a time. Feed Crunchy Appetizer first, followed by Sumptuous Soup, Tasty Blob, and Jiggly Dessert.',
        'Wait for each feed to register before sending the next carrier. Finish the Twin Fangs after all four have been eaten in sequence.',
      ], 'Keep the remaining carriers out of the soak until their turn.'),
      venomousAbyss(2883, 'The Coiled Altar', 'Watch Out Behind You', [
        'After Zul’jan falls, hold Malacrass in phase two through enough Dreadmarch casts for every player to gain Unnerving Fixation.',
        'Keep each Manifestation of Dread away from Soul Sever. Face your ghost to freeze it, then let it move again before pushing into phase three on Normal.',
        'Keep every player fixated through the kill. An additional Dreadmarch in the last phase can replace a lost fixation.',
      ]),
      venomousAbyss(2895, 'Ula’tek', 'No Egg Scramble', [
        'Collect the Greasy Hatchling from the ledge near the left drum before dropping to the arena. Plan a rotation of catchers and a path that avoids venom.',
        'Pass the egg before its 20-second carry timer expires. The catcher stands in the green landing circle. Rotate carriers while Butter Fingers prevents the previous carrier from catching it again.',
        'Dodge boss abilities with the egg and arrange a safe handoff during side chambers. Keep it intact until Ula’tek dies.',
      ], 'If the egg breaks or a catcher misses the circle, reset before the kill.'),
    ],
    links: [
      link('The Venomous Abyss raid map', '/atlas/retail/the-venomous-abyss/'),
      link('The Venomous Abyss audio tour', '/tours/raid-the-venomous-abyss/'),
      link('The Coiled Isle map', '/midnight/quelthalas/the-coiled-isle/'),
    ],
    relatedIds: [40232, 19349, 61854],
  },
];
