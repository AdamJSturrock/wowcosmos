export const legionOrders = {
  'death-knight': {
    hall: 'Acherus: The Ebon Hold',
    order: 'Knights of the Ebon Blade',
    location: 'A floating necropolis above the Broken Isles',
    story: 'Legion turns Acherus into a staging ground for the Ebon Blade and a new generation of the Four Horsemen.',
    map: ['Acherus', '/legion/broken-isles/acherus/'],
    artifacts: [
      ['Blood', 'Maw of the Damned', 'A rune-etched axe that feeds on the vitality of its victims.'],
      ['Frost', 'Blades of the Fallen Prince', 'Frostreaper and Icebringer are forged from fragments of Frostmourne.'],
      ['Unholy', 'Apocalypse', 'A blade steeped in pestilence and the history of the nathrezim.'],
    ],
  },
  'demon-hunter': {
    hall: 'The Fel Hammer',
    order: 'The Illidari',
    location: 'A captured Legion ship in Mardum',
    story: 'The Illidari take the fight to Mardum and turn a Legion vessel into their command post.',
    map: ['the Fel Hammer', '/legion/mardum/the-fel-hammer/'],
    artifacts: [
      ['Havoc', 'Twinblades of the Deceiver', 'The paired warglaives once belonged to the demon hunter Varedis Felsoul.'],
      ['Vengeance', 'Aldrachi Warblades', 'Weapons of the Aldrachi, a people who resisted the Burning Legion.'],
    ],
    note: 'Devourer arrived in Midnight and has no Legion artifact.',
  },
  druid: {
    hall: 'The Dreamgrove',
    order: 'Cenarion Circle',
    location: 'Val’sharah, with paths into the Emerald Dream',
    story: 'The Dreamgrove gives the druids a refuge and access to the Emerald Dream as corruption threatens Val’sharah.',
    map: ['the Dreamgrove', '/legion/broken-isles/the-dreamgrove/'],
    artifacts: [
      ['Balance', 'Scythe of Elune', 'A staff made from the Staff of Elune and a fang of the wolf Ancient Goldrinn.'],
      ['Feral', 'Fangs of Ashamane', 'Blades carrying the strength of the great panther Ancient Ashamane.'],
      ['Guardian', 'Claws of Ursoc', 'Fist weapons linked to Ursoc, one of Azeroth’s bear Ancients.'],
      ['Restoration', 'G’Hanir, the Mother Tree', 'A branch that carries some of the old tree’s healing power.'],
    ],
  },
  hunter: {
    hall: 'Trueshot Lodge',
    order: 'The Unseen Path',
    location: 'Highmountain, above the Broken Isles',
    story: 'The Unseen Path brings hunters from different traditions together in a lodge above Highmountain.',
    map: ['Trueshot Lodge', '/legion/broken-isles/trueshot-lodge/'],
    artifacts: [
      ['Beast Mastery', 'Titanstrike', 'A titan-engineered firearm discovered with the help of the storm wolf Hati.'],
      ['Marksmanship', 'Thas’dorah, Legacy of the Windrunners', 'A bow passed down through Silvermoon’s Windrunner family.'],
      ['Survival', 'Talonclaw, Spear of the Wild Gods', 'A Highmountain spear tied to generations of hunters and their battles.'],
    ],
  },
  mage: {
    hall: 'Hall of the Guardian',
    order: 'Tirisgarde',
    location: 'Dalaran, above the Broken Isles',
    story: 'The Tirisgarde reassembles in Dalaran to bring disparate magical traditions to the fight against the Legion.',
    map: ['the Hall of the Guardian', '/legion/broken-isles/hall-of-the-guardian/'],
    artifacts: [
      ['Arcane', 'Aluneth', 'A staff housing a powerful and outspoken arcane entity.'],
      ['Fire', 'Felo’melorn', 'A runeblade of the Sunstrider dynasty, reforged after the Third War.'],
      ['Frost', 'Ebonchill', 'The staff of Alodi, the first Guardian of Tirisfal.'],
    ],
  },
  monk: {
    hall: 'Temple of Five Dawns',
    order: 'Order of the Broken Temple',
    location: 'The Wandering Isle, on the back of Shen-zin Su',
    story: 'After the attack on the Peak of Serenity, the monks regroup on the Wandering Isle.',
    map: ['the Temple of Five Dawns', '/legion/the-wandering-isle/temple-of-five-dawns/'],
    artifacts: [
      ['Brewmaster', 'Fu Zan, the Wanderer’s Companion', 'A well-travelled staff associated with the jade serpent Yu’lon.'],
      ['Mistweaver', 'Sheilun, Staff of the Mists', 'The staff of Emperor Shaohao, bound to the mists that hid Pandaria.'],
      ['Windwalker', 'Fists of the Heavens', 'Weapons forged with a share of the wind lord Al’Akir’s power.'],
    ],
  },
  paladin: {
    hall: 'Sanctum of Light',
    order: 'Knights of the Silver Hand',
    location: 'Beneath Light’s Hope Chapel in the Eastern Plaguelands',
    story: 'Paladins from several orders gather beneath the chapel to renew the Silver Hand.',
    map: ['the Sanctum of Light', '/legion/eastern-kingdoms/sanctum-of-light/'],
    artifacts: [
      ['Holy', 'The Silver Hand', 'Tyr’s hammer gives this healing artifact a place in the earliest tales of the paladins.'],
      ['Protection', 'Truthguard', 'A titan-forged shield carried alongside the blade Oathseeker.'],
      ['Retribution', 'Ashbringer', 'A sword wielded by Alexandros Mograine and later by Tirion Fordring.', '/models/ashbringer/'],
    ],
  },
  priest: {
    hall: 'Netherlight Temple',
    order: 'Conclave',
    location: 'A Draenei temple in the Twisting Nether',
    story: 'The Conclave reunites priestly traditions of Light and Shadow in a temple beyond Azeroth.',
    map: ['Netherlight Temple', '/legion/netherlight-temple/'],
    artifacts: [
      ['Discipline', 'Light’s Wrath', 'A staff once sought by the Scarlet Crusade for its fight against the undead.'],
      ['Holy', 'T’uure, Beacon of the Naaru', 'A staff containing a shard of a naaru and linked to a long line of healers.'],
      ['Shadow', 'Xal’atath, Blade of the Black Empire', 'A dagger that speaks with a voice whose motives outlast the Legion campaign.'],
    ],
  },
  rogue: {
    hall: 'Hall of Shadows',
    order: 'The Uncrowned',
    location: 'Below Dalaran, through the Underbelly',
    story: 'Spies, thieves and assassins work together as the Uncrowned in a hidden corner of Legion’s Dalaran.',
    map: ['the Hall of Shadows', '/legion/broken-isles/hall-of-shadows/'],
    artifacts: [
      ['Assassination', 'The Kingslayers', 'Anguish and Sorrow, the blades associated with Garona Halforcen.'],
      ['Outlaw', 'The Dreadblades', 'Paired cutlasses whose legend includes a curse upon their bearer.'],
      ['Subtlety', 'Fangs of the Devourer', 'Twin daggers taken from the teeth of Goremaw, a Legion creature.'],
    ],
  },
  shaman: {
    hall: 'Heart of Azeroth',
    order: 'The Earthen Ring',
    location: 'The Maelstrom',
    story: 'The Earthen Ring meets where the elemental planes and Azeroth once came dangerously close.',
    map: ['Heart of Azeroth', '/legion/the-maelstrom/heart-of-azeroth/'],
    artifacts: [
      ['Elemental', 'The Fist of Ra-den', 'A weapon named for the titan keeper and charged with the power of storms.'],
      ['Enhancement', 'Doomhammer', 'An Orc weapon that passed from Orgrim Doomhammer to Thrall.', '/models/doomhammer/'],
      ['Restoration', 'Sharas’dal, Scepter of Tides', 'A scepter once held by Azshara, with power over water.'],
    ],
  },
  warlock: {
    hall: 'Dreadscar Rift',
    order: 'Council of the Black Harvest',
    location: 'A Legion realm reached through a portal',
    story: 'The Black Harvest takes a Legion stronghold and claims its demons for the fight against their former masters.',
    map: ['the Dreadscar Rift', '/legion/dreadscar-rift/'],
    artifacts: [
      ['Affliction', 'Ulthalesh, the Deadwind Harvester', 'A scythe linked to the harrowing of Deadwind Pass.'],
      ['Demonology', 'Skull of the Man’ari', 'The remains of a powerful eredar that still has its own designs.'],
      ['Destruction', 'Scepter of Sargeras', 'A scepter capable of tearing open gates between worlds.'],
    ],
  },
  warrior: {
    hall: 'Skyhold',
    order: 'The Valarjar',
    location: 'The Halls of Valor above Stormheim',
    story: 'Odyn draws champions to Skyhold to stand with the Valarjar against the Legion.',
    map: ['Skyhold', '/legion/broken-isles/skyhold/'],
    artifacts: [
      ['Arms', 'Strom’kar, the Warbreaker', 'The sword of Thoradin, the king who helped unite the early human tribes.'],
      ['Fury', 'Warswords of the Valarjar', 'Twin swords fashioned for Odyn’s champions and taken by Helya.'],
      ['Protection', 'Scale of the Earth-Warder', 'A shield forged from the scale of Neltharion before his fall as Deathwing.'],
    ],
  },
};

export const classCreators = {
  'death-knight': [
    ['Bicepspump', 'b1cepspump', 'Retail · Death Knight', 'Frost and Unholy theorycraft and gameplay.'],
  ],
  'demon-hunter': [
    ['Jedith', 'jedith', 'Retail · Havoc', 'Havoc builds, damage explanations and dungeon gameplay.'],
  ],
  druid: [
    ['Dorki', 'dorki', 'Retail · Tanking', 'Dungeon tanking across several classes, including Guardian Druid.'],
    ['Tactyks', 'tactyks', 'Retail · Guardian', 'Guardian Druid tanking guides and mythic dungeon routes.'],
  ],
  evoker: [
    ['Kesslive', 'kesslive', 'Retail · Devastation', 'Evoker damage guides, builds and endgame gameplay.'],
    ['Luckyone', 'luckyone1996', 'Retail · Augmentation and Devastation', 'Mythic raid perspectives and Evoker gameplay.'],
  ],
  hunter: [
    ['Azortharion', 'azortharion', 'Retail · Hunter', 'Hunter builds, raid analysis and Mythic+ gameplay.'],
  ],
  mage: [
    ['Preheat', 'preheat', 'Retail · Mage', 'Mage rotations, build decisions and endgame damage gameplay.'],
    ['Xaryu', 'xaryu', 'WoW · Mage and other classes', 'Mage PvP and adventures across different versions of WoW.'],
  ],
  monk: [
    ['Megasett', 'megasett', 'Retail · Mistweaver', 'Mistweaver healing, talent explanations and Mythic+ gameplay.'],
  ],
  paladin: [
    ['Ellesmere', 'ellesmere_gaming', 'Retail · Holy', 'Holy Paladin healing and high-end Mythic+ runs.'],
  ],
  priest: [
    ['AutomaticJak', 'automaticjak', 'Retail · Discipline and Holy', 'Dungeon and raid healing with explanations of damage patterns and cooldowns.'],
  ],
  rogue: [
    ['Whaazz', 'whaazz', 'WoW · Rogue PvP', 'Arena play, setup and coordinated crowd control.'],
  ],
  shaman: [
    ['Cdew', 'cdewx', 'WoW · Restoration and other healers', 'Competitive PvP healing and arena positioning.'],
  ],
  warlock: [
    ['Kalamazi', 'kalamazi', 'Retail · Warlock', 'Warlock theorycraft, raid play and talent guide breakdowns.'],
  ],
  warrior: [
    ['Critcake', 'critcakeeu', 'Retail · Warrior', 'Warrior damage gameplay and Mythic+ routes.'],
  ],
};
