import kalimdor from './kalimdor.js';
import easternKingdoms from './eastern-kingdoms.js';
import azerothExpansionsA from './azeroth-expansions-a.js';
import azerothExpansionsB from './azeroth-expansions-b.js';
import offworldRealms from './offworld-realms.js';
import cosmosDistant from './cosmos-distant.js';
import instancesClassicTbc from './instances-classic-tbc.js';
import instancesWrathCata from './instances-wrath-cata.js';
import instancesMopLegion from './instances-mop-legion.js';
import instancesBfaMidnight from './instances-bfa-midnight.js';

const baseLoreById = {
  ...kalimdor,
  ...easternKingdoms,
  ...azerothExpansionsA,
  ...azerothExpansionsB,
  ...offworldRealms,
  ...cosmosDistant,
};

const instanceLoreById = {
  ...instancesClassicTbc,
  ...instancesWrathCata,
  ...instancesMopLegion,
  ...instancesBfaMidnight,
};

function mergeInstanceLore(base, instances) {
  const merged = { ...base };
  for (const [id, dossier] of Object.entries(instances)) {
    const existing = merged[id];
    if (!existing) {
      merged[id] = dossier;
      continue;
    }
    const existingLen = JSON.stringify(existing).length;
    const incomingLen = JSON.stringify(dossier).length;
    if (incomingLen >= existingLen) {
      merged[id] = dossier;
      continue;
    }
    // Enrich existing atlas-chart dungeon dossiers without losing any prior lore.
    const existingHeadings = new Set((existing.sections || []).map(s => s.heading));
    const extraSections = (dossier.sections || []).filter(
      s => s.heading !== 'Origins & Setting' && !existingHeadings.has(s.heading),
    );
    merged[id] = {
      ...existing,
      sections: [...(existing.sections || []), ...extraSections],
    };
  }
  return merged;
}

export const deepLoreById = mergeInstanceLore(baseLoreById, instanceLoreById);

export function deepPlaceLore(id) {
  return id && Object.hasOwn(deepLoreById, id) ? deepLoreById[id] || undefined : undefined;
}
