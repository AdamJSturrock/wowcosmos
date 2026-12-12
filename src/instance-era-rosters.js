const originalEncounters = {
  deadmines: [
    [2613, "Rhahk'Zor", 'Defias Hideout', "Defeating the ogre foreman opens the next section of the mine."],
    ['miner-johnson', 'Miner Johnson', 'Defias Hideout', "This rare miner can appear in a side tunnel near the start of the mine."],
    [2626, 'Sneed', 'Mast Room', "Destroy the shredder first. Sneed climbs out to finish the fight on foot."],
    [2628, 'Gilnid', 'Goblin Foundry', "Gilnid defends the foundry between the mine tunnels and the shipyard."],
    [2629, 'Mr. Smite', 'Ironclad Cove', "Mr. Smite guards the gangplank and changes weapons during the fight."],
    [2630, 'Captain Greenskin', 'Ironclad Cove', "Greenskin and his shipboard patrol can catch players as they work up the decks."],
    [2632, 'Cookie', 'Ironclad Cove', "The ship’s cook is an optional fight aboard the juggernaut."],
    [2631, 'Edwin VanCleef', 'Ironclad Cove', "Edwin VanCleef leads the Defias on the upper deck and calls in allies during the fight."],
  ],
  'shadowfang-keep': [
    ['rethilgore', 'Rethilgore', null, "Free one of Rethilgore’s prisoners to open the way into the courtyard."],
    ['razorclaw-the-butcher', 'Razorclaw the Butcher', null, "The keep’s butcher waits in the kitchen past the courtyard."],
    ['baron-silverlaine', 'Baron Silverlaine', null, "The former lord of the keep haunts the dining hall."],
    ['commander-springvale', 'Commander Springvale', null, "The commander still leads his undead guards inside the keep."],
    ['odo-the-blindwatcher', 'Odo the Blindwatcher', null, "Odo fights beside his bats in the upper sections of the keep."],
    ['deathsworn-captain', 'Deathsworn Captain', null, "This rare ghost patrols the keep and may be absent on a run."],
    ['fenrus-the-devourer', 'Fenrus the Devourer', null, "Arugal’s giant wolf guards the route through the keep."],
    ['wolf-master-nandos', 'Wolf Master Nandos', null, "Nandos fights alongside his pack before the final ascent to Arugal."],
    ['archmage-arugal', 'Archmage Arugal', null, "Arugal teleports between platforms in his chamber and attacks at range."],
  ],
  scholomance: [
    ['kirtonos-the-herald', 'Kirtonos the Herald', null, "This optional fight begins when a player uses Blood of Innocents at the brazier."],
    ['jandice-barov', 'Jandice Barov', null, "Jandice splits into illusions. Find the real one to continue the fight."],
    ['rattlegore', 'Rattlegore', null, "The bone guardian stands in the Great Ossuary."],
    ['marduk-blackpool', 'Marduk Blackpool', null, "Marduk shares the classroom with Vectus and the students."],
    ['vectus', 'Vectus', null, "Vectus teaches the students in the classroom alongside Marduk."],
    ['ras-frostwhisper', 'Ras Frostwhisper', null, "Ras is the lich overseeing the school for the Scourge. His magic centers on frost."],
    ['instructor-malicia', 'Instructor Malicia', null, "Malicia is one of the six guardians whose defeat brings out Gandling."],
    ['doctor-theolen-krastinov', 'Doctor Theolen Krastinov', null, "Known as the Butcher, Krastinov is one of the six guardians in the lower studies."],
    ['lorekeeper-polkelt', 'Lorekeeper Polkelt', null, "Polkelt guards one of the studies that must be cleared for Gandling to appear."],
    ['the-ravenian', 'The Ravenian', null, "The Ravenian is one of the guardians of Gandling’s lower studies."],
    ['lord-alexei-barov', 'Lord Alexei Barov', null, "Lord Barov guards one of the six studies around the headmaster’s chamber."],
    ['lady-illucia-barov', 'Lady Illucia Barov', null, "The party needs to clear Lady Barov’s study along with the other five."],
    ['darkmaster-gandling', 'Darkmaster Gandling', null, "The headmaster appears after all six guardians in the lower studies fall."],
  ],
  'scarlet-monastery': [
    ['interrogator-vishas', 'Interrogator Vishas', 'Graveyard', "Vishas holds prisoners in the torture rooms of the Graveyard wing."],
    ['bloodmage-thalnos', 'Bloodmage Thalnos', 'Graveyard', "Thalnos waits in the crypt at the far end of the Graveyard wing."],
    ['high-inquisitor-fairbanks', 'High Inquisitor Fairbanks', 'Cathedral', "Fairbanks is an optional encounter in a hidden room off the Cathedral."],
    ['scarlet-commander-mograine', 'Scarlet Commander Mograine', 'Cathedral', "Mograine falls in the first phase of the Cathedral fight. Whitemane later revives him."],
    ['high-inquisitor-whitemane', 'High Inquisitor Whitemane', 'Cathedral', "Whitemane puts the group to sleep and resurrects Mograine during their shared fight."],
  ],
  'scarlet-halls': [
    ['houndmaster-loksey', 'Houndmaster Loksey', 'Library', "Loksey fights with his hounds near the front of the Library."],
    ['arcanist-doan', 'Arcanist Doan', 'Library', "Defeat Doan and open his strongbox to obtain the Scarlet Key for the Armory and Cathedral."],
    ['herod', 'Herod', 'Armory', "Move away from Herod’s whirlwind and prepare for the trainees that enter after he falls."],
  ],
};

const cataclysmDeadmines = [89, 90, 91, 92, 93, 95];

export function applyInstanceEraRoster(instance) {
  if (instance.id === 'deadmines-dungeon') {
    const bosses = new Map(instance.bosses.map(boss => [boss.id, boss]));
    instance.bosses = cataclysmDeadmines.map(id => bosses.get(id)).filter(Boolean);
  }

  if (!Object.hasOwn(originalEncounters, instance.id)) return;
  const existing = new Map(instance.bosses.map(boss => [boss.id, boss]));
  // These original layouts have a single composite chart. The later floor
  // coordinates and journal are for different encounters and maps.
  instance.floors = [{ floor: 1, name: instance.name, image: instance.classicImage }];
  instance.journalId = null;
  instance.bosses = originalEncounters[instance.id].map(([key, name, area, summary]) => ({
    id: typeof key === 'number' ? key : `classic-${key}`,
    name,
    names: existing.get(key)?.names,
    summary,
    floor: 1,
    ...(area ? { area } : {}),
  }));
}
