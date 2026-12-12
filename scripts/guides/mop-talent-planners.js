import { rogueTalentTiers } from '../../src/rogue-talent-data.js';
import { additionalMopTalentGuides } from './additional-mop-talents.js';
import { druidTalentGuide, druidTalentTiers } from './druid.js';
import { hunterTalentGuide, hunterTalentTiers } from './hunter.js';
import { mageTalentGuide, mageTalentTiers } from './mage.js';
import { monkTalentGuide, monkTalentTiers } from './monk.js';
import { rogueTalentGuide } from './rogue.js';

const existingPlanners = [
  ['Druid', ['Balance', 'Feral', 'Guardian', 'Restoration'], druidTalentGuide, druidTalentTiers],
  ['Hunter', ['Beast Mastery', 'Marksmanship', 'Survival'], hunterTalentGuide, hunterTalentTiers],
  ['Mage', ['Arcane', 'Fire', 'Frost'], mageTalentGuide, mageTalentTiers],
  ['Monk', ['Brewmaster', 'Mistweaver', 'Windwalker'], monkTalentGuide, monkTalentTiers],
  ['Rogue', ['Assassination', 'Combat', 'Subtlety'], rogueTalentGuide, rogueTalentTiers],
].map(([className, specials, guide, tiers]) => ({ ...guide, className, talentPlanner: { className, specials, tiers } }));

export const mopTalentGuides = [...existingPlanners, ...additionalMopTalentGuides]
  .sort((a, b) => a.className.localeCompare(b.className, 'en'));

export const mopTalentDirectory = {
  slug: 'talent-planners',
  title: 'Mists of Pandaria Classic Talent Planners',
  summary: 'Choose from all 11 classes, compare talents by level, and share your build for Mists Classic patch 5.5.4.',
  type: 'talent-directory',
};
