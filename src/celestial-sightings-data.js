const art = file => new URL(file, import.meta.url).href;

export const sightingDifficulties = {
  easy: { label: 'Easy', scope: 'Major world' },
  medium: { label: 'Medium', scope: 'Plane, rift, moon or Pantheon' },
  hard: { label: 'Hard', scope: 'Distant world, comet or invasion point' },
  special: { label: 'Special · Fixed', scope: 'Fixed location' },
};

export const sightings = [
  {
    id: 'exiles-hope', name: 'The Exile’s Hope', category: 'Hearthstone · Draenei starship',
    difficulty: 'easy',
    art: art('./sighting-exiles-hope.webp'), accent: '#b9a0ff',
    description: 'When the Burning Legion threatened Argus, the Draenei fled into the stars. The Exile’s Hope is the starship any Hearthstone class can build on that voyage.',
  },
  {
    id: 'astral-compass', name: 'The Astral Compass', category: 'Hearthstone · Hunter starship',
    difficulty: 'easy',
    art: art('./sighting-astral-compass.webp'), accent: '#8de2bc',
    description: 'A green sphere sits at the heart of the Hunter’s ship, framed in gold. Starship Pieces add their power to the vessel before launch.',
  },
  {
    id: 'celestial-archive', name: 'The Celestial Archive', category: 'Hearthstone · Druid starship',
    difficulty: 'easy',
    art: art('./sighting-celestial-archive.webp'), accent: '#d6e98a',
    description: 'Gold scroll-like fins frame a magenta crystal on the Druid’s starship. It is one of six class ships introduced in The Great Dark Beyond.',
  },
  {
    id: 'legions-bane', name: 'The Legion’s Bane', category: 'Hearthstone · Demon Hunter starship',
    difficulty: 'medium',
    art: art('./sighting-legions-bane.webp'), accent: '#adf78c',
    description: 'Fel-green sails curl around the Demon Hunter’s hull. The ship carries the fight against the Burning Legion into the Great Dark Beyond.',
  },
  {
    id: 'nethers-eye', name: 'The Nether’s Eye', category: 'Hearthstone · Warlock starship',
    difficulty: 'medium',
    art: art('./sighting-nethers-eye.webp'), accent: '#caa8ff',
    description: 'A dark circular opening peers out from the Warlock ship’s serrated green hull. Warlocks can build the vessel from their own Starship Pieces.',
  },
  {
    id: 'scavengers-will', name: 'The Scavenger’s Will', category: 'Hearthstone · Rogue starship',
    difficulty: 'hard',
    art: art('./sighting-scavengers-will.webp'), accent: '#f7b380',
    description: 'Pale-blue fins sweep back from a gold prow. The Rogue’s starship makes use of what others leave behind, coming together as its pieces fall in battle.',
  },
  {
    id: 'spirits-passage', name: 'The Spirits’ Passage', category: 'Hearthstone · Death Knight starship',
    difficulty: 'hard',
    art: art('./sighting-spirits-passage.webp'), accent: '#a7d9fa',
    description: 'A skull-shaped prow and an ice-blue crystal mark the Death Knight’s starship. It takes the class’s familiar imagery into the Great Dark Beyond.',
  },
  {
    id: 'battlecruiser', name: 'Battlecruiser', category: 'Hearthstone · Heroes of StarCraft',
    difficulty: 'hard',
    art: art('./sighting-battlecruiser.webp'), accent: '#f5d39a',
    description: 'Hearthstone’s Heroes of StarCraft crossover brings the Terran Battlecruiser into the fleet. Paladins, Shamans, and Warriors launch it as their Terran starship.',
  },
  {
    id: 'uluu', name: 'Uluu, the Everdrifter', category: 'Hearthstone · Roaming sighting',
    difficulty: 'special',
    art: art('./uluu-cutout.webp'), accent: '#9ee4d7', anchor: 'uluu',
    clue: 'Some worlds turn in place. One small wilderness travels the dark on the back of something older than any map.',
    description: 'A gentle giant drifts among the stars with a living landscape on his back. Watch the sky for his slow passage through the Great Dark Beyond.',
  },
  {
    id: 'vindicaar', name: 'The Vindicaar', category: 'Warcraft · Lightforged vessel',
    difficulty: 'special',
    art: art('./sighting-vindicaar.webp'), accent: '#ffdc96', anchor: 'argus',
    clue: 'Follow the Lightforged on their homecoming. Above the world their kin fled, a second vessel finished the journey the first could not.',
    description: 'The Vindicaar ferried the champions of Azeroth to Argus and served as their command ship during the Legion campaign.',
  },
];

// Anchors are grouped into Easy (3 ships), Medium (2 ships), and Hard (3 ships).
// Azeroth gathers the recovered fleet, Uluu roams the Great Dark Beyond, and
// The Vindicaar remains fixed above Argus.
export const sightingAnchorTiers = {
  easy: {
    outland: 'What shattered realm remained after Ner’zhul opened gateways to other worlds?',
    draenor: 'On which unshattered homeworld did Garrosh rally the Iron Horde before the Dark Portal turned red?',
    shadowlands: 'Which realm of many afterlives began sending every soul to the Maw when its Arbiter fell silent?',
    'caverns-of-time': 'From which Tanaris sanctuary do the bronze dragons send champions back to protect Medivh as he opens the Dark Portal?',
    'emerald-dream': 'Which realm did Xavius corrupt from the Rift of Aln, twisting it into a nightmare?',
    karesh: 'On the ruins of which homeworld did the Shadowguard try to restore Dimensius at Manaforge Omega?',
    predacea: 'One gate leads to a bastion of ice and a world of fungus. In what storm do those roads meet?',
  },
  medium: {
    firelands: 'In which elemental realm could Ragnaros finally be slain after his defeat in Molten Core?',
    'throne-of-the-tides': 'A riptide rises through the halls of a king whose court is measured in fathoms. Which realm lies beyond that tide?',
    deepholm: 'Which realm nearly collapsed after Deathwing shattered its World Pillar on his way back to Azeroth?',
    skywall: 'Which windy elemental realm hangs above Uldum, where Al’Akir commanded the Conclave of Wind?',
    mardum: 'Which prison did Sargeras shatter to free the demons that would become his Burning Legion?',
    skyhold: 'Which warrior order hall received the heroes Odyn’s val’kyr carried back from the brink of death?',
    helheim: 'Below the halls where the honoured feast, a hound guards the road to a different throne. What realm lies beyond the hound?',
    'telogrus-rift': 'Where did Magister Umbric and Alleria Windrunner gather the exiled ren’dorei amid floating fragments of Void?',
    'dreadscar-rift': 'Which Legion portal world did the Council of the Black Harvest claim from the pit lord Jagganoth as their Order Hall?',
    'netherlight-temple': 'Which sanctuary did the draenei build to study the fallen naaru Saa’ra before priests made it their Order Hall?',
    niskara: 'On which Burning Legion prison world were Alleria Windrunner and Locus-Walker held captive?',
    'white-lady': 'Which pale moon of Azeroth did Tyrande darken over Darkshore when invoking the Night Warrior?',
    'blue-child': 'Which smaller, sapphire-hued moon orbits Azeroth beside its larger pale sister?',
    'pale-lady': 'Which cold blue moon lights the skies above Shadowmoon Valley on alternate Draenor?',
    sun: 'What blazing star do the tauren revere as An’she and the blood elves call Belore?',
    'seat-of-the-pantheon': 'At which titan gathering place did Azeroth’s champions confront Argus the Unmaker while Illidan remained behind as Sargeras’s jailer?',
    amanthul: 'Which leader of the Pantheon watches over the flow of time and blessed the bronze dragonflight?',
    eonar: 'Which Lifebinder of the Pantheon hid her spirit on a distant verdant refuge after Sargeras struck her down?',
    norgannon: 'Which keeper of arcane knowledge in the Pantheon inscribed his lore into ancient titan discs?',
    khazgoroth: 'Which smith of the Pantheon shaped mountains at his forge and lent his name to a deep dwarven homeland?',
    golganneth: 'Which titan of the Pantheon summons storms at sea with the call of his horn?',
    aggramar: 'Which titan once served as the Pantheon’s Avenger, wielding the fiery blade Taeshalach?',
    sargeras: 'Which fallen champion of the Pantheon turned against his kin and forged the Burning Legion?',
  },
  hard: {
    'invasion-aurinor': 'Which Legion invasion world rises on sheer floating cliffs where Pit Lord Vilemus appears?',
    'invasion-bonich': 'Through which misty forest invasion point on Argus’s portal network does Mistress Alluradel strike?',
    'invasion-cengar': 'Which volcanic Legion invasion world is commanded by Matron Folnuna?',
    'invasion-naigtal': 'In which fungal marsh reached through Argus’s portals does Inquisitor Meto lead the Legion?',
    'invasion-sangua': 'Which blood-soaked Legion invasion world of bone fields is ruled by Sotanathor?',
    'invasion-val': 'Across which icy ridged invasion world does the beholder Occularus watch for intruders?',
    anshuul: 'Which abyssal comet has its orbit redirected whenever a Beacon to the Beyond tears open the Void?',
    anxoth: 'Which indigo-blue abyssal comet near the edge of the Void is invoked by Dimensius’s trinket from Manaforge Omega?',
    anzuq: 'Which rose-magenta abyssal comet near the edge of the Void is invoked by Screams of a Forgotten Sky?',
    'draenor-comet': 'Which icy streak crosses the Staff constellation every 547 years in the rare alignment Ner’zhul used to open his portals?',
    elunaria: 'On which lush distant world did Eonar’s spirit shelter inside the Elarian Sanctuary before Antorus opened a way there?',
    nathreza: 'Which obsidian dreadlord homeworld did Illidan shatter after raiding the Legion’s archive, leaving dozens of moonlets behind?',
    nihilam: 'Near which distant planet did the Pantheon confront Sargeras, leaving a warped place demons called the Doom World?',
    fanlindeskor: 'Which blue-stone world beneath amber skies and four unnamed moons did Velen show Anduin after the Legion ravaged it?',
    xoroth: 'Which scorched Twisting Nether world is home to the dreadsteeds, reached by Portal Keeper Hasabel from Antorus?',
    rancora: 'Which world of festering pools and skittering creatures does Portal Keeper Hasabel open a gate to during the Antorus raid?',
    xerrath: 'Which world did the Burning Legion destroy as a show of force while enslaving the dreadsteeds, remembered in a lost warlock codex?',
    xandros: 'To the ruined fragments of which world did Teron’gor retreat through a portal from Talador on alternate Draenor?',
    fyzandi: 'Which forested homeworld of Thiernax and Qadarin was scarred by an Old God’s impact during the Endless War?',
    karkora: 'Which mortal world did the naaru T’uure save by shattering itself in a burst of Light to drive Dimensius away?',
    nashabor: 'Which world of crimson salt plains, cool purple lakes, and giant lily pads gave refuge to the Nethersent?',
    shargel: 'On which icy refuge did fleeing draenei hope to shelter from the Burning Legion, only to walk into an ambush?',
    tarratus: 'Which demon prison world is linked to an Antorus keystone famed for releasing the brilliance of its radiant sun?',
    centralis: 'Which world resisted the Burning Legion longer than most until Kil’jaeden sent Gorelix and the Maw of the Damned to leave it lifeless?',
    navane: 'Which world’s united defenders were turned against one another when the dreadlord Kathra’natir wielded Apocalypse?',
    kerxan: 'Which world was weakened by the rivalries of four giant rulers before the Burning Legion conquered it?',
    'unnamed-corrupted-world': 'Which unnamed planet’s Void-corrupted worldsoul led the Dark Titan to split the entire globe in two?',
    'unnamed-aldrachi-world': 'Which unnamed planet did Sargeras order set ablaze after defeating the warblade champion Toranaar?',
    'unnamed-murmur-world': 'Which unnamed planet was shattered in a cataclysm after spellcasters failed to contain the sound elemental they summoned?',
    'shattered-grove': 'To which scattered-island portal destination does a Maldraxxus Broker send adventurers on a world quest sharing Aurinor’s terrain?',
    'chills-reach': 'To which snowy portal destination did the Broker So’mi lead a trade party across terrain resembling Val?',
    'harasamid-sector': 'In which distant trade sector did a Consortium runner at Aeris Landing report seventeen new orders and a veldarite market collapse?',
    'xarodi-sector': 'In which Consortium trade sector did markets for gems and metals reopen, as reported to Gezhe at Aeris Landing?',
  },
};

export const sightingAnchorClues = {
  ...sightingAnchorTiers.easy,
  ...sightingAnchorTiers.medium,
  ...sightingAnchorTiers.hard,
};

export const sightingAnchorDifficulty = Object.fromEntries(
  Object.entries(sightingAnchorTiers).flatMap(([tier, entries]) =>
    Object.keys(entries).map(anchor => [anchor, tier])),
);

export const sightingAnchors = Object.keys(sightingAnchorClues);
