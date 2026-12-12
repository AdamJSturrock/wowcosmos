import { questHelpPath } from './library-paths.js';

export const questEditionLabels = new Map([
  ['retail', 'Retail'],
  ['classic', 'Classic Era'],
  ['tbc-wrath', 'Burning Crusade & Wrath'],
  ['forever', 'WoW: Forever'],
]);

export const questPageSize = 12;

export function compareQuestNames(a, b, compare) {
  return compare(a.name, b.name) || a.id - b.id;
}

export function mergeQuestEditions(matches) {
  const byId = new Map();
  for (const match of matches) {
    const current = byId.get(match.quest.id);
    if (current) current.editionCount += 1;
    else byId.set(match.quest.id, { ...match, editionCount: 1 });
  }
  return [...byId.values()];
}

export function questRecordPath(id, edition) {
  const path = `${questHelpPath}${id}/`;
  return questEditionLabels.has(edition) ? `${path}?edition=${edition}` : path;
}

export function questIdFromPath(path) {
  const id = /^\/quests\/([1-9][0-9]{0,9})\/?$/.exec(path)?.[1];
  return id ? Number(id) : null;
}

export const questRecordBucketCount = 128;

export const questRecordDataPath = id => `/quest-record-data/${id % questRecordBucketCount}.json`;
