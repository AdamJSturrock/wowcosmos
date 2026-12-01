import kalimdor from './kalimdor.js';
import easternKingdoms from './eastern-kingdoms.js';
import azerothExpansionsA from './azeroth-expansions-a.js';
import azerothExpansionsB from './azeroth-expansions-b.js';
import offworldRealms from './offworld-realms.js';
import cosmosDistant from './cosmos-distant.js';

export const deepLoreById = {
  ...kalimdor,
  ...easternKingdoms,
  ...azerothExpansionsA,
  ...azerothExpansionsB,
  ...offworldRealms,
  ...cosmosDistant,
};

export function deepPlaceLore(id) {
  return id && Object.hasOwn(deepLoreById, id) ? deepLoreById[id] || undefined : undefined;
}
