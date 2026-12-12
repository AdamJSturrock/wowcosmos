import { atlasNavigationUrl } from './atlas-url.js';
import { localizePath } from './i18n.js';
import { questHelpPath } from './library-paths.js';

export { questHelpPath };

export const defiasFinalDrop = {
  questId: 166,
  item: 'Head of VanCleef',
  source: 'Edwin VanCleef',
  location: 'The Deadmines · Ironclad Cove',
};

export function defiasFinalDropMap(edition, locale) {
  if (edition !== 'classic' && edition !== 'forever') return null;
  return atlasNavigationUrl(edition === 'classic' ? '#classic/deadmines' : '#deadmines', '?floor=2', locale);
}

export const questGuides = [
  {
    path: `${questHelpPath}lost-in-battle/`,
    name: 'Lost in Battle',
    key: 'lost',
    id: 4921,
    terms: '4921 Olgra Mankrik Mankirk Mankriks wife Beaten Corpse Disparition au combat Perdida en la batalla In der Schlacht vermisst',
    maps: [
      { edition: 'classic', path: '/classic/kalimdor/the-barrens/?quest=4921', zoneKey: 'barrens' },
      { edition: 'forever', path: '/forever/kalimdor/the-barrens/?quest=4921', zoneKey: 'barrens' },
    ],
    waypoint: [49.3, 50.3],
    waypointMap: 1413,
  },
  {
    path: `${questHelpPath}the-defias-brotherhood/`,
    name: 'The Defias Brotherhood',
    key: 'defias',
    id: 155,
    terms: '155 142 defias traitor missing escort Sentinel Hill Moonbrook Westfall',
    maps: [
      { edition: 'classic', path: '/classic/eastern-kingdoms/westfall/?quest=155', zoneKey: 'westfall' },
      { edition: 'forever', path: '/forever/eastern-kingdoms/westfall/?quest=155', zoneKey: 'westfall' },
    ],
  },
  {
    path: `${questHelpPath}morbent-fel/`,
    name: 'Morbent Fel',
    key: 'fel',
    id: 55,
    terms: '55 325 Morbent’s Bane immune shield Duskwood Raven Hill',
    maps: [{ edition: 'classic', path: '/classic/eastern-kingdoms/duskwood/?quest=55', zoneKey: 'duskwood' }],
  },
];

export const questHelpPaths = [questHelpPath, ...questGuides.map(({ path }) => path)];

export function questGuidePathFor(questId, edition) {
  const guide = questGuides.find(candidate => candidate.id === Number(questId) &&
    candidate.maps.some(map => map.edition === edition));
  return guide ? localizePath(guide.path) : null;
}
