import { explorationAndQuestAchievements } from './achievements/exploration-quests.js';
import { raidAchievements } from './achievements/raids.js';
import { collectionAndReputationAchievements } from './achievements/collections-reputation.js';

export const achievementCategories = [
  { id: 'exploration', name: 'Exploration', description: 'Reveal zones and work toward continent-wide exploration achievements.' },
  { id: 'quests', name: 'Quests', description: 'Finish zone stories, side quests and Loremaster achievements.' },
  { id: 'dungeons-raids', name: 'Dungeons & Raids', description: 'Plan encounter challenges and earn legacy raid mounts.' },
  { id: 'collections', name: 'Collections', description: 'Grow your mount journal and hunt for raid pets.' },
  { id: 'reputation', name: 'Reputation', description: 'Earn faction standing, titles and mounts.' },
];

export const achievementRecords = [
  ...explorationAndQuestAchievements,
  ...raidAchievements,
  ...collectionAndReputationAchievements,
];
