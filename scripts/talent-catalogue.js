import { readFileSync } from 'node:fs';
import { guidePath } from '../src/guide-links.js';
import { talentsPath } from '../src/library-paths.js';
import { mopTalentDirectory, mopTalentGuides } from './guides/mop-talent-planners.js';

const manifest = JSON.parse(readFileSync(new URL('../src/talent-directory.json', import.meta.url), 'utf-8'));
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const guideIds = ['retail', 'forever', 'tbc-classic', 'mop-classic'];
const guideAliases = { midnight: 'retail', 'burning-crusade-classic': 'tbc-classic' };
const expansionArtIds = {
  retail: 'midnight',
  'classic-era': 'classic',
  hardcore: 'classic',
  'season-of-discovery': 'classic',
  'tbc-classic': 'burning-crusade',
  'wrath-classic': 'wrath',
  'cataclysm-classic': 'cataclysm',
  'mop-classic': 'mists',
  'warlords-of-draenor': 'warlords',
};
const gameArt = {
  midnight: '/src/home-card-midnight.webp',
  forever: '/src/home-card-forever.webp',
  classic: '/src/home-card-classic.webp',
};
const tierGuide = guidePath('mop-classic', 'classes');
export const talentClassId = name => name.toLowerCase().replaceAll(' ', '-');
export const talentEditionPath = id => `${talentsPath}${id}/`;

const mists = {
  id: 'mop-classic',
  title: 'Mists of Pandaria Classic',
  patch: '5.5.4',
  summary: mopTalentDirectory.summary,
  model: 'tier',
  guidePath: tierGuide,
  guideId: 'mop-classic',
  path: guidePath('mop-classic', mopTalentDirectory.slug),
  expansions: ['mists'],
  art: '/src/audio-tours/titles/expansion-mists.webp',
  entries: mopTalentGuides.map(guide => ({
    id: talentClassId(guide.className),
    name: guide.className,
    className: guide.className,
    path: guidePath('mop-classic', guide.slug),
  })),
};

function cataloguedEdition(edition) {
  const { id, title, patch, model, entries, expansions = [] } = edition;
  if (!idPattern.test(id) || !title || !patch || !['point', 'retail', 'tier'].includes(model) || !entries.length) {
    throw new Error(`Invalid talent edition ${id}`);
  }
  const guideId = guideAliases[id] ?? id;
  const path = talentEditionPath(id);
  const artId = expansionArtIds[id] ?? expansions[0] ?? id;
  return {
    ...edition, expansions, guideId, path,
    guidePath: edition.guidePath ?? (guideIds.includes(guideId) ? guidePath(guideId, 'classes') : null),
    art: gameArt[artId] ?? `/src/audio-tours/titles/expansion-${artId}.webp`,
    entries: entries.map(entry => {
      if (!idPattern.test(entry.id) || !entry.name || !entry.className
        || entry.dataPath !== `/talent-data/${id}/${entry.id}.json`) {
        throw new Error(`Invalid talent entry ${id}/${entry.id}`);
      }
      return { ...entry, path: path + entry.id + '/' };
    }),
  };
}

// Mists planners retain their existing links and share parameters.
const editions = manifest.editions.map(cataloguedEdition);
export const talentEditions = [...editions.slice(0, 2), mists, ...editions.slice(2)];
export const talentRoutes = new Map([[talentsPath, {}]]);
export const talentDataPaths = new Set();
for (const edition of talentEditions) {
  if (edition === mists) continue;
  if (talentRoutes.has(edition.path) || edition.id === mists.id) throw new Error(`Duplicate talent edition ${edition.id}`);
  talentRoutes.set(edition.path, { edition });
  for (const entry of edition.entries) {
    if (talentRoutes.has(entry.path)) throw new Error(`Duplicate talent route ${entry.path}`);
    talentRoutes.set(entry.path, { edition, entry });
    talentDataPaths.add(entry.dataPath);
  }
}

export function talentEditionForGuide(id) {
  return talentEditions.find(edition => edition.guideId === id || edition.id === id);
}

export function talentEntriesForClass(edition, className) {
  if (!edition || !className) return [];
  const id = talentClassId(className);
  return edition.entries.filter(entry => talentClassId(entry.className) === id);
}

export function talentEditionsForExpansion(id, version) {
  return talentEditions.filter(edition => edition.expansions?.includes(id) && (!version
    || edition.patch === version || edition.patch.startsWith(version + '.')));
}
