export const classEditions = [
  { id: 'retail', label: 'Retail', title: 'Retail · Midnight', talents: 'Specializations and talent trees' },
  { id: 'forever', label: 'WoW Forever', title: 'WoW Forever', talents: 'Talent paths' },
  { id: 'classic-era', label: 'Classic Era', title: 'Classic Era', talents: 'Talent trees and builds' },
  { id: 'tbc-classic', label: 'Burning Crusade', title: 'Burning Crusade Classic Anniversary', talents: 'Talent trees and builds' },
  { id: 'mop-classic', label: 'Mists Classic', title: 'Mists of Pandaria Classic', talents: 'Specializations and talent choices' },
];

const classic = {
  Alliance: {
    Human: 'mage paladin priest rogue warlock warrior',
    Dwarf: 'hunter paladin priest rogue warrior',
    'Night Elf': 'druid hunter priest rogue warrior',
    Gnome: 'mage rogue warlock warrior',
  },
  Horde: {
    Orc: 'hunter rogue shaman warlock warrior',
    Forsaken: 'mage priest rogue warlock warrior',
    Tauren: 'druid hunter shaman warrior',
    Troll: 'hunter mage priest rogue shaman warrior',
  },
};

const burningCrusade = {
  Alliance: {
    ...classic.Alliance,
    Draenei: 'hunter mage paladin priest shaman warrior',
  },
  Horde: {
    ...classic.Horde,
    'Blood Elf': 'hunter mage paladin priest rogue warlock',
  },
};

const forever = {
  Alliance: {
    Human: classic.Alliance.Human + ' hunter',
    Dwarf: classic.Alliance.Dwarf + ' shaman',
    'Night Elf': classic.Alliance['Night Elf'],
    Gnome: classic.Alliance.Gnome + ' priest',
    'Skyborne (High Order)': 'druid hunter mage rogue warrior',
  },
  Horde: {
    Orc: classic.Horde.Orc + ' mage',
    Forsaken: classic.Horde.Forsaken + ' paladin',
    Tauren: classic.Horde.Tauren,
    Troll: classic.Horde.Troll + ' warlock',
    'Skyborne (Windshaper)': 'druid hunter rogue shaman warrior',
  },
};

const mists = {
  Alliance: {
    Human: 'death-knight hunter mage monk paladin priest rogue warlock warrior',
    Dwarf: 'death-knight hunter mage monk paladin priest rogue shaman warlock warrior',
    'Night Elf': 'death-knight druid hunter mage monk priest rogue warrior',
    Gnome: 'death-knight mage monk priest rogue warlock warrior',
    Draenei: 'death-knight hunter mage monk paladin priest shaman warrior',
    Worgen: 'death-knight druid hunter mage priest rogue warlock warrior',
  },
  Horde: {
    Orc: 'death-knight hunter mage monk rogue shaman warlock warrior',
    Forsaken: 'death-knight hunter mage monk priest rogue warlock warrior',
    Tauren: 'death-knight druid hunter monk paladin priest shaman warrior',
    Troll: 'death-knight druid hunter mage monk priest rogue shaman warlock warrior',
    'Blood Elf': 'death-knight hunter mage monk paladin priest rogue warlock warrior',
    Goblin: 'death-knight hunter mage priest rogue shaman warlock warrior',
  },
  'Faction choice': {
    Pandaren: 'hunter mage monk priest rogue shaman warrior',
  },
};

const retailCommon = 'hunter mage priest rogue warlock warrior';
const retail = {
  Alliance: {
    Human: 'death-knight monk paladin',
    Dwarf: 'death-knight monk paladin shaman',
    'Night Elf': 'death-knight demon-hunter druid monk',
    Gnome: 'death-knight monk',
    Draenei: 'death-knight monk paladin shaman',
    Worgen: 'death-knight druid monk',
    'Void Elf': 'death-knight demon-hunter monk',
    'Lightforged Draenei': 'death-knight monk paladin',
    'Dark Iron Dwarf': 'death-knight monk paladin shaman',
    'Kul Tiran': 'death-knight druid monk shaman',
    Mechagnome: 'death-knight monk',
  },
  Horde: {
    Orc: 'death-knight monk shaman',
    Forsaken: 'death-knight monk',
    Tauren: 'death-knight druid monk paladin shaman',
    Troll: 'death-knight druid monk shaman',
    'Blood Elf': 'death-knight demon-hunter monk paladin',
    Goblin: 'death-knight monk shaman',
    'Nightborne': 'death-knight monk',
    'Highmountain Tauren': 'death-knight druid monk shaman',
    'Mag’har Orc': 'death-knight monk shaman',
    'Zandalari Troll': 'death-knight druid monk paladin shaman',
    Vulpera: 'death-knight monk shaman',
  },
  'Faction choice': {
    Pandaren: 'death-knight monk shaman',
    Dracthyr: 'evoker',
    Earthen: 'monk paladin shaman',
    Haranir: 'druid monk shaman',
  },
};

const rosters = { retail, forever, 'classic-era': classic, 'tbc-classic': burningCrusade, 'mop-classic': mists };

export const classRaceNotes = {
  retail: {
    'demon-hunter': 'The Void Elf Demon Hunter combination is unlocked through a quest line.',
    evoker: 'Dracthyr can join either the Alliance or the Horde. Evokers have a dedicated starting experience in the Forbidden Reach.',
  },
  forever: {
    druid: 'Skyborne have their own starting experience and can follow the Alliance High Order or Horde Windshapers.',
    hunter: 'Skyborne have their own starting experience and can follow the Alliance High Order or Horde Windshapers.',
    mage: 'Skyborne Mages follow the Alliance High Order.',
    rogue: 'Skyborne have their own starting experience and can follow the Alliance High Order or Horde Windshapers.',
    shaman: 'Skyborne Shamans follow the Horde Windshapers.',
    warrior: 'Skyborne have their own starting experience and can follow the Alliance High Order or Horde Windshapers.',
  },
  'classic-era': {
    paladin: 'Paladins are Alliance-only in Classic Era.',
    shaman: 'Shamans are Horde-only in Classic Era.',
  },
  'mop-classic': {
    'death-knight': 'The Death Knight has its own introductory campaign. Its starting experience begins in Acherus.',
  },
};

export function classRaceGroups(classId, editionId) {
  return Object.entries(rosters[editionId]).flatMap(([faction, roster]) => {
    const races = Object.entries(roster)
      .filter(([, classes]) => (editionId === 'retail' ? retailCommon + ' ' + classes : classes).split(' ').includes(classId))
      .map(([name]) => name);
    return races.length ? [{ faction, races }] : [];
  });
}
