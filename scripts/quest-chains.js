import { readFileSync } from 'node:fs';
import { formatSingleWaypoint } from '../src/gathering.js';
import { defiasChainPath, questChainsPath, questHelpPath } from '../src/library-paths.js';

export const editions = [
  { id: 'forever', title: 'WoW: Forever', stormwind: 'stormwind' },
  { id: 'classic', title: 'Classic Era', stormwind: 'stormwind-city' },
];

export const chainPath = edition => defiasChainPath(edition.id);
export const questChainPages = new Map(editions.map(edition => [chainPath(edition), edition]));
export const questChainPaths = [...questChainPages.keys()];
export const questChainRedirects = new Map([
  [questChainsPath, questHelpPath],
  ...editions.map(edition => [`${questChainsPath}defias-brotherhood/${edition.id}/`, chainPath(edition)]),
].flatMap(([from, to]) => [[from, to], [from.slice(0, -1), to]]));

const steps = [
  [65, 'Find Wiley in Lakeshire', 'Speak to Gryan Stoutmantle at Sentinel Hill, then find Wiley the Black at the Lakeshire inn.', 'sentinel', 'lakeshire'],
  [132, 'Bring Wiley’s note to Westfall', 'Take Wiley’s Note back to Gryan at Sentinel Hill.', 'lakeshire', 'sentinel'],
  [135, 'Take the note to SI:7', 'Find Master Mathias Shaw in Old Town, Stormwind, and hand over the note.', 'sentinel', 'old-town'],
  [141, 'Deliver Shaw’s report', 'Return to Sentinel Hill with Shaw’s Report.', 'old-town', 'sentinel'],
  [142, 'Intercept the Defias Messenger', 'Check the roads near Moonbrook for the moving messenger. Take the message back to Gryan.', 'sentinel', 'sentinel', 'messenger'],
  [155, 'Escort the Defias Traitor', 'Speak to the Defias Traitor near Gryan. Stay close during the escort to the hideout, then return to Sentinel Hill.', 'sentinel', 'sentinel', 'hideout'],
  [166, 'Confront Edwin VanCleef', 'Enter the Deadmines through Moonbrook. Defeat VanCleef and return to Gryan with the Head of VanCleef.', 'sentinel', 'sentinel'],
];

const locations = {
  sentinel: 'Sentinel Hill',
  lakeshire: 'Lakeshire',
  'old-town': 'Old Town',
  messenger: 'Defias Messenger patrol',
  hideout: 'Defias hideout',
};

const chains = new Map();

export function defiasChain(edition) {
  if (chains.has(edition.id)) return chains.get(edition.id);
  const data = JSON.parse(readFileSync(new URL(`../src/gathering/quests-${edition.id}.json`, import.meta.url), 'utf8')).quests;
  const mapId = { westfall: 1436, 'redridge-mountains': 1433, [edition.stormwind]: 1453 };
  const zones = {
    westfall: { title: 'Westfall', path: `/${edition.id}/eastern-kingdoms/westfall/` },
    'redridge-mountains': { title: 'Redridge Mountains', path: `/${edition.id}/eastern-kingdoms/redridge-mountains/` },
    [edition.stormwind]: { title: 'Stormwind City', path: `/${edition.id}/eastern-kingdoms/elwynn-forest/${edition.stormwind}/` },
  };
  const point = (tuple, place, role) => {
    const [name, zone, x, y] = tuple;
    if (!mapId[zone] || ![x, y].every(v => Number.isFinite(v) && v > 0 && v < 1000)) {
      throw new Error(`Invalid ${edition.id} waypoint for ${place}`);
    }
    return { name, zone, x, y, place, role, mapId: mapId[zone] };
  };
  const route = steps.map(([id, title, text, from, to, via], index) => {
    const quest = data[id];
    const previous = steps[index - 1]?.[0];
    if (previous && ![data[previous].next].flat().includes(id) && ![quest.prev].flat().includes(previous)) {
      throw new Error(`Missing ${edition.id} prerequisite for quest ${id}`);
    }
    const points = [point(quest.s, from, 'Quest giver')];
    if (via) {
      const objective = quest.o.find(o => o.p);
      const item = objective.k === 'item' ? objective.n : null;
      points.push({
        ...point([objective.src || locations[via], objective.z, ...objective.p], via, item ? 'Item drop' : 'Objective'),
        item,
      });
    }
    points.push(point(quest.e || quest.s, to, 'Turn in'));
    return { id, number: index + 1, title, text, points, indoor: id === 166 };
  });

  const waypointLines = [];
  let previousKey;
  const pins = new Map();
  for (const step of route) {
    for (const point of step.points) {
      const key = `${point.zone}:${point.x}:${point.y}`;
      if (key !== previousKey) {
        waypointLines.push(formatSingleWaypoint({
          mapId: point.mapId, x: point.x / 1000, y: point.y / 1000,
          meta: { name: `Step ${step.number} · ${point.name}` },
        }));
      }
      previousKey = key;
      if (!pins.has(point.place)) pins.set(point.place, { ...point, title: locations[point.place], steps: new Set() });
      pins.get(point.place).steps.add(step.number);
    }
  }

  const chain = {
    route, zones, pins: [...pins.values()],
    waypoints: waypointLines.join('\n'), minimumLevel: data[65].r,
  };
  chains.set(edition.id, chain);
  return chain;
}
