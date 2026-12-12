const updated = '2026-12-12';
const field = '/guides/field-guide/';
const outland = '/burning-crusade/outland/';
const pandaria = '/mists-of-pandaria/pandaria/';
const midnight = '/midnight/quelthalas/';
const shattrath = outland + 'terokkar-forest/shattrath-city/';
const silvermoonClassic = '/burning-crusade/eastern-kingdoms/eversong-woods/silvermoon-city/';
const silvermoonMidnight = midnight + 'eversong-woods/silvermoon-city/';

export const factionEntries = [
  {
    slug: 'silvermoon-blood-elves',
    title: 'The Blood Elves of Silvermoon',
    summary: 'Trace the fall and rebuilding of Quel’Thalas across two versions of Silvermoon, and see how the Sunwell changed the Blood Knights.',
    updated,
    quickStart: [
      'Open Burning Crusade Eversong Woods and trace the Dead Scar up to the ruins beside Silvermoon.',
      'Follow the story to Quel’Danas, then open the rebuilt city to begin the Midnight campaign.',
    ],
    art: { src: '/src/lore-silvermoon.webp', caption: 'Silvermoon City in Midnight', credit: 'Blizzard Entertainment' },
    sections: [
      {
        heading: 'From high elves to sin’dorei',
        paragraphs: [
          'The high elves founded Quel’Thalas and raised Silvermoon near the Sunwell, whose arcane magic sustained their kingdom for generations. During the Third War, Arthas carved a path through the forest, overwhelmed Ranger-General Sylvanas Windrunner’s defense and used the Sunwell to raise Kel’Thuzad. The Dead Scar still marks the route of the attack on older maps.',
          'Prince Kael’thas Sunstrider took the name sin’dorei, or blood elves, for the survivors in memory of those killed. With the well poisoned, Kael’thas destroyed it. The survivors faced withdrawal from the magic they had relied on. Kael’thas sought help abroad and left Lor’themar Theron to safeguard the homeland.',
        ],
        links: [
          ['Trace the Dead Scar through Eversong Woods', '/burning-crusade/eastern-kingdoms/eversong-woods/'],
          ['Read Lor’themar’s story', field + 'characters/lorthemar-theron/'],
        ],
      },
      {
        heading: 'Who led the rebuilding',
        paragraphs: [
          'Lor’themar became Regent Lord of Quel’Thalas. Halduron Brightwing led the Farstriders, whose rangers defended the kingdom, and Grand Magister Rommath brought magical techniques back from Outland. Lady Liadrin, a former priest, led a new order of paladins called the Blood Knights. Her early order drew the Light from M’uru, a captive naaru.',
          'The playable Burning Crusade blood elves belong to the Horde and rebuild from the eastern half of Silvermoon. Kael’thas’s followers in Outland take a different path. By the time the prince tries to summon Kil’jaeden through the Sunwell, he is fighting the defenders of the kingdom he once led.',
        ],
        links: [
          ['Meet Lady Liadrin and the Blood Knights', field + 'characters/lady-liadrin/'],
          ['Open the older Silvermoon City map', silvermoonClassic],
        ],
      },
      {
        heading: 'What changed at the Sunwell',
        paragraphs: [
          'The Shattered Sun Offensive brought blood elves and draenei together against the Legion on Quel’Danas. After the raid stops Kil’jaeden, Velen restores the Sunwell using what remains of M’uru. The restored well carries both Light and arcane magic. For Liadrin, that change marks the end of taking the Light from a captive and a new beginning for her order.',
          'In Midnight, Xal’atath’s Devouring Host attacks the restored well. The starting campaign returns to Eversong and Silvermoon, now a shared hub for both factions in designated districts. Alliance visitors should use the shared areas and follow the campaign’s directions when entering the city.',
        ],
        links: [
          ['See Sunwell Plateau’s raid map', '/atlas/retail/sunwell-plateau/'],
          ['Open the Isle of Quel’Danas in Midnight', midnight + 'isle-of-queldanas/'],
          ['Begin the Midnight campaign', '/guides/retail/midnight/'],
        ],
      },
      {
        heading: 'Compare the city across expansions',
        table: {
          caption: 'Silvermoon and Quel’Danas by era',
          columns: ['Era', 'Start here', 'What you can see'],
          rows: [
            ['The Burning Crusade', 'Eversong Woods and Silvermoon', 'See the ruined western city and the capital the Horde blood elves rebuilt beside it.'],
            ['The Burning Crusade finale', 'Quel’Danas and Sunwell Plateau', 'Follow the Shattered Sun coalition and the final confrontation with the Legion. Check the Anniversary phase for raid availability.'],
            ['Midnight', 'Silvermoon and the Eversong campaign', 'Use the Bazaar and other shared districts, then visit Quel’Danas to see the renewed siege.'],
          ],
        },
        links: [
          ['Open the rebuilt Silvermoon', silvermoonMidnight],
          ['Listen to Kael’thas’s story', '/tours/kaelthas-sunstrider/'],
        ],
      },
    ],
    links: [
      ['Inspect Lor’themar in 3D', '/models/lorthemar/'],
      ['Inspect Lady Liadrin in 3D', '/models/lady-liadrin/'],
    ],
  },
  {
    slug: 'aldor',
    title: 'The Aldor of Shattrath',
    summary: 'Find Ishanah at Aldor Rise, choose an allegiance at the Terrace of Light, and take each Legion token to the right vendor.',
    updated,
    quickStart: [
      'Finish City of Light with Khadgar at Shattrath’s Terrace of Light.',
      'Compare the two banks’ shoulder inscriptions and profession rewards before choosing the Aldor.',
      'Use Marks of Kil’jaeden before Honored. Save Fel Armaments for reputation and the Holy Dust needed for inscriptions.',
    ],
    art: { src: '/src/audio-tours/art/shattrath-city.webp', caption: 'Shattrath City, home to Aldor Rise and the Scryer’s Tier', credit: 'Blizzard Entertainment' },
    sections: [
      {
        heading: 'The priests at Aldor Rise',
        paragraphs: [
          'The Aldor are a draenei priesthood that helped restore Shattrath after the city’s destruction. They serve the naaru alongside the Sha’tar and are led by High Priestess Ishanah. Find her in the Shrine of Unending Light on Aldor Rise, reached by the western lift from the lower city.',
          'When Voren’thal’s blood elves arrived, the priests remembered the attacks Shattrath had survived. The Scryers’ surrender gave the city new allies, but relations remained tense. Both groups work under A’dal. As an adventurer, gaining standing with one generally costs standing with the other.',
        ],
        links: [
          ['Locate Aldor Rise and the Terrace of Light', shattrath],
          ['Compare the Scryers’ reputation route', field + 'factions/scryers/'],
        ],
      },
      {
        heading: 'Choose your allegiance at the Terrace of Light',
        steps: [
          'Enter Shattrath from Terokkar Forest. If you need the introduction, check the Haggard War Veteran at the entrance for A’dal.',
          'Meet A’dal and Khadgar in the central Terrace of Light. Accept City of Light and escort Khadgar’s servant all the way around its circuit.',
          'Return to Khadgar and accept Allegiance to the Aldor once you have checked the shoulder inscriptions and recipes for your character. Follow the hand-off to Ishanah.',
        ],
        paragraphs: [
          'The Aldor and Scryers are separate from the Alliance and Horde. Either player faction can choose either allegiance, though character race can affect initial standing. Check the reputation panel before buying tokens.',
        ],
        links: [
          ['Find Khadgar at the Terrace of Light', field + 'characters/khadgar/'],
          ['Compare Outland faction rewards and dungeon access', '/guides/tbc-classic/reputation/'],
        ],
      },
      {
        heading: 'Spend the right tokens at each rank',
        table: {
          caption: 'Aldor turn-ins in Burning Crusade Classic',
          columns: ['Item', 'Who takes it', 'When to use it'],
          rows: [
            ['Mark of Kil’jaeden', 'Adyen the Lightwarden, Aldor Rise', 'Use the lower-tier marks until Honored. Look for lower-level Legion agents in Terokkar and Nagrand.'],
            ['Mark of Sargeras', 'Adyen the Lightwarden, Aldor Rise', 'Save these for Honored and beyond if you still have lower-tier marks. Higher-level Legion enemies such as those at Legion Hold are a source.'],
            ['Fel Armament', 'Ishanah, Shrine of Unending Light', 'Trade for reputation and Holy Dust. Keep the dust for Inscriber Saalyn at the Aldor bank.'],
          ],
        },
        links: [
          ['Plan a farm in Terokkar Forest', outland + 'terokkar-forest/'],
          ['Find Legion Hold in Shadowmoon Valley', outland + 'shadowmoon-valley/'],
        ],
      },
      {
        heading: 'Buy the reward or recover your standing',
        paragraphs: [
          'Inscriber Saalyn trades Holy Dust for shoulder inscriptions. Compare the lesser tier at Honored with the greater tier at Exalted. Check your own profession trainer and the Aldor quartermaster before committing to Exalted for one item. Tailors who want the Aldor spellthread patterns should inspect the exact recipe and standing requirement first.',
          'If you joined the Scryers and want to switch, find Sha’nir in Shattrath’s Lower City. Strained Supplies and the repeatable More Venom Sacs use Dreadfang Venom Sacs to work back toward Neutral with the Aldor. Stop buying recovery tokens once you reach Neutral and move to the regular Aldor turn-ins.',
        ],
        links: [
          ['Open the Shattrath map for the bank and Lower City', shattrath],
          ['Plan your Outland professions', '/guides/tbc-classic/professions/'],
        ],
      },
    ],
    links: [
      ['Inspect A’dal in 3D', '/models/adal-naaru/'],
      ['Compare the Scryers', field + 'factions/scryers/'],
    ],
  },
  {
    slug: 'scryers',
    title: 'The Scryers of Shattrath',
    summary: 'Follow Voren’thal’s break with Kael’thas, then earn Scryer reputation through Firewing Signets, Sunfury Signets and Arcane Tomes.',
    updated,
    art: { src: '/src/audio-tours/art/kaelthas-fel.webp', caption: 'Kael’thas Sunstrider, whose army Voren’thal deserted', credit: 'WoWCosmos Concept Art' },
    quickStart: [
      'Finish City of Light at Shattrath’s Terrace of Light, then choose Allegiance to the Scryers.',
      'Hand Firewing Signets to Magistrix Fyalenn until Honored and save Sunfury Signets for later ranks.',
      'Trade Arcane Tomes to Voren’thal for Arcane Runes, the currency for Scryer shoulder inscriptions.',
    ],
    sections: [
      {
        heading: 'Why Voren’thal surrendered',
        paragraphs: [
          'Voren’thal brought a force of Kael’thas’s soldiers to Shattrath and laid down his weapons before A’dal. He had foreseen that the naaru were his people’s chance of survival. The defectors became the Scryers, a faction that shares Shattrath’s defense with the Aldor while keeping its own leaders, vendors and seat in the city.',
          'This split matters when you travel through Outland. The blood elves at Firewing Point and the Sunfury holdings in Netherstorm are enemies of Shattrath. The Scryers are the defectors who oppose them, and the signets taken from those forces help you earn Scryer standing.',
        ],
        links: [
          ['Listen to the story of Kael’thas Sunstrider', '/tours/kaelthas-sunstrider/'],
          ['Compare the Aldor of Shattrath', field + 'factions/aldor/'],
        ],
      },
      {
        heading: 'Reach the Scryer’s Tier',
        steps: [
          'Meet A’dal and Khadgar at the Terrace of Light and finish City of Light by following Khadgar’s servant.',
          'Choose Allegiance to the Scryers and take the follow-up to Voren’thal the Seer. Use the southern lift to the Scryer’s Tier.',
          'Find Magistrix Fyalenn near the tier’s entrance for signets. Find Voren’thal farther into the tier for tomes and Inscriber Veredis in the Scryer bank for shoulder inscriptions.',
        ],
        paragraphs: [
          'If you are choosing for loot, check the exact reward before turning in the allegiance quest. The Scryer’s Bloodgem trinket and the Scryer spellthread patterns are distinct from the Aldor offerings. A character’s starting reputation can vary, so use the bar in your reputation panel to work out how much you need.',
        ],
        links: [
          ['Find the Scryer’s Tier in Shattrath', shattrath],
          ['Compare other pre-raid gearing sources', '/guides/tbc-classic/gearing/'],
        ],
      },
      {
        heading: 'Take a farm route that matches your standing',
        table: {
          caption: 'Scryer token routes in Burning Crusade Classic',
          columns: ['Item', 'Where to start', 'When to use it'],
          rows: [
            ['Firewing Signet', 'Firewing Point, Terokkar Forest', 'Turn in to Magistrix Fyalenn until Honored.'],
            ['Sunfury Signet', 'Higher-level blood elf camps, such as Manaforge B’naar in Netherstorm', 'Continue through the later ranks with Fyalenn.'],
            ['Arcane Tome', 'Higher-level Outland blood elf enemies or the Auction House', 'Take to Voren’thal for reputation and an Arcane Rune. Keep enough runes for the inscriptions you want.'],
            ['Dampscale Basilisk Eye', 'Basilisks in Terokkar Forest', 'If standing is below Neutral, take eyes to Arcanist Adyria in Lower City to recover it.'],
          ],
        },
        links: [
          ['Find Firewing Point on the Terokkar Forest map', outland + 'terokkar-forest/'],
          ['Find Manaforge B’naar on the Netherstorm map', outland + 'netherstorm/'],
        ],
      },
      {
        heading: 'Troubleshoot a missing turn-in',
        paragraphs: [
          'Each regular token has an introductory quest before the repeatable hand-in. Check Fyalenn’s single-quest options if a stack of signets seems unusable. If Firewing Signets disappear from her options at Honored, move on to Sunfury Signets or tomes.',
          'To defect from the Aldor, start Voren’thal’s Visions with Arcanist Adyria and repeat More Basilisk Eyes until Neutral. The process reduces Aldor standing as Scryer standing rises. Once regular turn-ins open, take your remaining tokens to the tier. Inscriber Veredis sells lesser shoulder inscriptions at Honored and greater ones at Exalted for Arcane Runes.',
        ],
        links: [
          ['Open Shattrath to find Lower City and the bank', shattrath],
          ['Check the rest of the Outland reputation routes', '/guides/tbc-classic/reputation/'],
        ],
      },
    ],
    links: [
      ['Read Khadgar’s Shattrath story', field + 'characters/khadgar/'],
      ['Compare Aldor shoulder inscriptions and tokens', field + 'factions/aldor/'],
    ],
  },
  {
    slug: 'shado-pan',
    title: 'The Shado-Pan of Pandaria',
    summary: 'Follow Taran Zhu from the monastery to Townlong Steppes, then choose the right reputation for riding tigers or Throne of Thunder gear.',
    updated,
    quickStart: [
      'Visit the monastery in Kun-Lai Summit to see what the sha did to the order.',
      'For regular Shado-Pan reputation, go to Rushi the Fox at Shado-Pan Garrison in Townlong Steppes.',
      'For Shado-Pan Assault reputation, follow the Isle of Thunder story to Throne of Thunder.',
    ],
    art: { src: '/src/audio-tours/art/taran-zhu.webp', caption: 'Taran Zhu, leader of the Shado-Pan', credit: 'Blizzard Entertainment' },
    sections: [
      {
        heading: 'Why the order trains behind the wall',
        paragraphs: [
          'The Shado-Pan guard Pandaria’s monasteries and the frontier along the Serpent’s Spine. They respond to threats that local villages cannot meet alone, including the mantid and the sha. Those entities feed on powerful emotions. The order’s discipline gives its members a way to face fear, anger and hatred without giving the sha that opening.',
          'During the Pandaria campaign the order stretches across several fronts. Master Snowdrift trains warriors in the monastery. Taran Zhu encounters the Horde and Alliance while trying to keep their conflict from bringing more sha to his homeland.',
        ],
        links: [
          ['Read Taran Zhu’s route through Pandaria', field + 'characters/taran-zhu/'],
          ['Open the Kun-Lai Summit map', pandaria + 'kun-lai-summit/'],
        ],
      },
      {
        heading: 'Follow the Sha of Hatred across the frontier',
        paragraphs: [
          'Shado-Pan Monastery is the dungeon in Kun-Lai Summit. Follow the route through Gu Cloudstrike and Master Snowdrift to the Sha of Violence and Taran Zhu. For the final encounter, recover from high Hatred by using Meditate when safe, and move out of the Ring of Malice.',
          'Continue the outdoor story through Townlong Steppes from the east. The order pursues the Sha of Hatred in this part of the campaign while responding to yaungol and mantid attacks. Pick up flight paths when you pass the Shado-Pan camps so it is easier to return for level-90 dailies.',
        ],
        links: [
          ['Open the Shado-Pan Monastery floor map', '/atlas/retail/shado-pan-monastery/'],
          ['Follow the western route through Townlong Steppes', pandaria + 'townlong-steppes/'],
          ['Prepare for Pandaria dungeons', '/guides/mop-classic/dungeons/'],
        ],
      },
      {
        heading: 'Work toward Shado-Pan rewards',
        steps: [
          'Take Townlong Steppes quests as you level. At 90, check the available daily quests at the Shado-Pan Garrison. In Mists of Pandaria Classic you can start these without reaching Revered with the Golden Lotus.',
          'Choose an available Shado-Pan companion when the daily route offers one. Finish a single cluster of objectives before returning to the garrison.',
          'At Revered, buy and use the Grand Commendation of the Shado-Pan from Rushi the Fox to speed up later reputation gains. Check Rushi’s stock again at Exalted for the riding tigers.',
        ],
        links: [
          ['Find the Shado-Pan Garrison on the Townlong map', pandaria + 'townlong-steppes/'],
          ['Compare the wider Pandaria reputation routes', '/guides/mop-classic/reputation/'],
        ],
      },
      {
        heading: 'Choose the right Shado-Pan reputation',
        table: {
          caption: 'Two separate factions in Mists of Pandaria Classic',
          columns: ['Reputation', 'Activity', 'Quartermasters and rewards'],
          rows: [
            ['Shado-Pan', 'Townlong quests and garrison dailies', 'Rushi the Fox at Shado-Pan Garrison. Look here for the commendation and Exalted riding tigers.'],
            ['Shado-Pan Assault', 'Throne of Thunder bosses and some Isle of Thunder quests. Raid trash caps just short of Friendly.', 'Teng of the Flying Daggers near Throne of Thunder or Ao Pye at Niuzao Temple. Check their stock for raid-tier catch-up gear.'],
          ],
        },
        links: [
          ['Find the Isle of Thunder', pandaria + 'isle-of-thunder/'],
          ['Open the Throne of Thunder floor map', '/atlas/retail/throne-of-thunder/'],
          ['Plan your Pandaria raid runs', '/guides/mop-classic/raids/'],
        ],
      },
    ],
    links: [
      ['Inspect Taran Zhu in 3D', '/models/taran-zhu/'],
      ['Listen to the Throne of Thunder story', '/tours/raid-throne-of-thunder/'],
    ],
  },
  {
    slug: 'darkspear',
    title: 'The Darkspear Trolls',
    summary: 'Follow the Darkspear from Sen’jin’s alliance with Thrall to the Echo Isles, Vol’jin’s rebellion and Rokhan’s heritage quest.',
    updated,
    quickStart: [
      'Open Classic Durotar and follow the road from the Valley of Trials to Sen’jin Village.',
      'Compare the same coast in Retail to see where the reclaimed Echo Isles became the troll starting area.',
      'For Retail heritage armor, take a Darkspear troll at level 50 or above to the Return to the Echo Isles quest.',
    ],
    art: { src: '/src/audio-tours/art/voljin.webp', caption: 'Vol’jin, Darkspear chieftain and later Warchief of the Horde', credit: 'Blizzard Entertainment' },
    sections: [
      {
        heading: 'From island exiles to Thrall’s Horde',
        paragraphs: [
          'Before they settled in Durotar, the Darkspear had already been driven from their home among the jungle trolls. Thrall met Chief Sen’jin’s tribe on islands where the Horde sought shelter on its way to Kalimdor. Sen’jin died during the fighting there. Vol’jin, his son, led the surviving Darkspear, who eventually settled off the coast of the new Horde homeland.',
          'Sen’jin Village preserves the old chieftain’s name. From the village on the southeast coast, look out toward the Echo Isles. Many of the tribe’s later stories take place on that short stretch between the mainland and the islands.',
        ],
        links: [
          ['Follow the road to Sen’jin Village on the Classic map', '/classic/kalimdor/durotar/'],
          ['Inspect Thrall in 3D', '/models/thrall/'],
        ],
      },
      {
        heading: 'Zalazane, Vol’jin and the struggle for the isles',
        paragraphs: [
          'Zalazane seized control of the Echo Isles through witchcraft and drove much of the tribe to the mainland. In original-era Durotar, playable trolls start alongside orcs in the Valley of Trials. The road to Sen’jin Village leads into the story of the occupied islands.',
          'Vol’jin later led the operation that reclaimed the islands, with help from Bwonsamdi. In the Cataclysm version of Durotar, a troll who uses the racial starting area begins on those reclaimed islands. The two starting routes therefore show different stages of the same story.',
        ],
        links: [
          ['Compare the coast in modern Durotar', '/midnight/kalimdor/durotar/'],
          ['Follow Vol’jin’s life and the rebellion', field + 'characters/voljin/'],
        ],
      },
      {
        heading: 'From the Darkspear Rebellion to Rokhan',
        paragraphs: [
          'Under Garrosh Hellscream, Vol’jin organized open resistance. The struggle reached Orgrimmar during the Siege of Orgrimmar. After Garrosh fell, Thrall chose Vol’jin as Warchief. Vol’jin died from his wounds after the Broken Shore, and Rokhan later took on leadership of the tribe and represents it on the Horde council.',
          'For a playable follow-up in Retail, bring a level 50 or higher Darkspear troll to Orgrimmar and look for Zi’guma or the Return to the Echo Isles quest. On the islands, continue with Rokhan. Completion unlocks the Covenant of the Darkspear and Loyalty of the Darkspear heritage ensembles.',
        ],
        links: [
          ['Find the capital on the Retail Orgrimmar map', '/midnight/kalimdor/durotar/orgrimmar/'],
          ['Open the Siege of Orgrimmar raid map', '/atlas/retail/siege-of-orgrimmar/'],
        ],
      },
      {
        heading: 'Where to begin in each version',
        table: {
          caption: 'Darkspear routes by game version',
          columns: ['Version', 'Starting landmark', 'What to follow'],
          rows: [
            ['Classic Era', 'Valley of Trials', 'Head to Sen’jin Village and look out toward the islands occupied by Zalazane.'],
            ['WoW Forever', 'Durotar', 'Open the Forever map for your realm’s settlements and travel routes.'],
            ['Retail', 'Echo Isles or Orgrimmar', 'For the original racial route, use the reclaimed islands. For the heritage quest, look for Return to the Echo Isles.'],
          ],
        },
        links: [
          ['Open Durotar in Forever', '/forever/kalimdor/durotar/'],
          ['Plan travel with the Forever world map guide', '/guides/forever/world-map/'],
        ],
      },
    ],
    links: [
      ['Inspect Vol’jin in 3D', '/models/voljin/'],
      ['Read the story of Vol’jin', field + 'characters/voljin/'],
    ],
  },
];
