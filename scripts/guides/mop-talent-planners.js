import { rogueTalentTiers } from '../../src/rogue-talent-data.js';
import { druidTalentGuide, druidTalentTiers } from './druid.js';
import { hunterTalentGuide, hunterTalentTiers } from './hunter.js';
import { mageTalentGuide, mageTalentTiers } from './mage.js';
import { monkTalentGuide, monkTalentTiers } from './monk.js';
import { rogueTalentGuide } from './rogue.js';

export const mopTalentGuides = [
  ['Druid', druidTalentGuide, druidTalentTiers],
  ['Hunter', hunterTalentGuide, hunterTalentTiers],
  ['Mage', mageTalentGuide, mageTalentTiers],
  ['Monk', monkTalentGuide, monkTalentTiers],
  ['Rogue', rogueTalentGuide, rogueTalentTiers],
].map(([className, guide, tiers]) => ({ ...guide, className, talentPlanner: { className, tiers } }));

export const mopTalentDirectory = {
  slug: 'talent-planners',
  title: 'Mists of Pandaria Classic Talent Planners',
  summary: 'Choose a class, compare talents by level, and save or share a build for Mists Classic patch 5.5.4.',
  type: 'talent-directory',
};
