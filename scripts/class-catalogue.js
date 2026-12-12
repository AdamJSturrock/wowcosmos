import { classPath, classesPath, guideClassAnchor } from '../src/library-paths.js';
import { guideEditions } from './guide-catalogue.js';
import { guideClassProfiles } from './guide-class-profiles.js';
import { classEditions, classRaceGroups, classRaceNotes } from './class-availability.js';
import { classCreators, legionOrders } from './class-legion-and-creators.js';
import { classStories } from './class-stories.js';

export { classesPath };
export const classArtPath = (id, size = 'hero') => '/src/class-' + id + '-' + size + '.webp';

export const classRoles = { tank: 'Tank', healer: 'Healer', damage: 'Damage' };
export const classRanges = { melee: 'Melee', ranged: 'Ranged', 'mid-range': 'Mid-range', flexible: 'Flexible' };

const identities = {
  'death-knight': ['Death Knight', 'Plate', 'DK'],
  'demon-hunter': ['Demon Hunter', 'Leather', 'DH Illidari'],
  druid: ['Druid', 'Leather', 'bear cat resto boomkin'],
  evoker: ['Evoker', 'Mail', 'dracthyr aug'],
  hunter: ['Hunter', 'Mail in Retail', 'bm marksman'],
  mage: ['Mage', 'Cloth', 'arcane fire frost'],
  monk: ['Monk', 'Leather', 'brew mist wind'],
  paladin: ['Paladin', 'Plate', 'pally ret prot'],
  priest: ['Priest', 'Cloth', 'disc holy shadow'],
  rogue: ['Rogue', 'Leather', 'assa sub'],
  shaman: ['Shaman', 'Mail in Retail', 'ele enhance resto'],
  warlock: ['Warlock', 'Cloth', 'lock aff demo destro'],
  warrior: ['Warrior', 'Plate', 'arms fury prot'],
};

const classicAlternatives = {
  Priest: {
    Shadow: 'Keep Shadow Word: Pain active and use Shadowform when your build has unlocked it.',
  },
  Hunter: {
    Marksmanship: 'Build around ranged weapon damage, Aimed Shot and party support through Trueshot Aura.',
    Survival: 'Use traps and defensive talents to give your ranged attacks room to work.',
  },
  Paladin: {
    Holy: 'Heal with mana-based spells and adjust your blessings to suit the group.',
    Protection: 'Use a shield, Holy Shield and Consecration to hold enemies. Plan for pulls without a taunt.',
    Retribution: 'Use a two-handed weapon, Seals and Judgement, and bring blessings to a party.',
  },
  Shaman: {
    Elemental: 'Use Lightning Bolt, Chain Lightning and offensive totems with care for your mana.',
    Enhancement: 'Use weapon imbues, Stormstrike and group totems to fight at close range.',
    Restoration: 'Heal with efficient direct casts and reach clustered allies with Chain Heal.',
  },
};

const editionDescriptions = {
  'classic-era': classicAlternatives,
  'tbc-classic': {
    Hunter: {
      'Beast Mastery': 'Fight alongside a strengthened pet while planning your shots around the Auto Shot timer.',
    },
  },
  'mop-classic': {
    'Death Knight': {
      Blood: 'Spend Frost and Unholy runes on Death Strike to heal after taking damage and build a Blood Shield.',
      Frost: 'Spend runes and Runic Power on weapon strikes and frost attacks, using Killing Machine when it triggers.',
      Unholy: 'Keep diseases up, strengthen your ghoul with Death Coil, and use Dark Transformation when it is ready.',
    },
    Monk: {
      Brewmaster: 'Turn part of incoming damage into Stagger and decide when to spend Chi on Purifying Brew.',
      Mistweaver: 'Use Renewing Mist to prepare for group damage, then spend Chi on Uplift when allies need healing.',
      Windwalker: 'Build Chi and use Rising Sun Kick and Fists of Fury around your available resources.',
    },
  },
};

function classSpecs(name, edition) {
  const profiles = guideClassProfiles[edition] ?? guideClassProfiles['tbc-classic'];
  const rows = profiles[name]?.[1] ?? [];
  return rows.map(([title, role, range, description]) => {
    return { title, role, range, description: editionDescriptions[edition]?.[name]?.[title] ?? description };
  });
}

function buildEdition(id, name, edition) {
  const races = classRaceGroups(id, edition.id);
  const specs = races.length ? classSpecs(name, edition.id) : [];
  const guideEdition = guideEditions.find(guide => guide.id === edition.id);
  const overview = guideEdition?.guides.find(guide => guide.slug === 'classes')?.path;
  return {
    ...edition, races, specs,
    roles: [...new Set(specs.filter(spec => spec.title !== 'Enhancement (dungeon tank)').map(spec => spec.role))],
    note: classRaceNotes[edition.id]?.[id],
    overview: overview && overview + '#' + guideClassAnchor(id, edition.id),
    guides: guideEdition?.guides.filter(guide => guide.className === name) ?? [],
  };
}

export const classes = Object.entries(identities).map(([id, [name, armour, aliases]]) => ({
  ...classStories[id],
  id, name, armour, aliases,
  path: classPath(id),
  accent: guideClassProfiles.retail[name][0],
  editions: classEditions.map(edition => buildEdition(id, name, edition)),
  legion: legionOrders[id],
  creators: classCreators[id],
}));

export const classById = new Map(classes.map(entry => [entry.id, entry]));
export const classByPath = new Map(classes.map(entry => [entry.path, entry]));
export const classPaths = [classesPath, ...classByPath.keys()];
