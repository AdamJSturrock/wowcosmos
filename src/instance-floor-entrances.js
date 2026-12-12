import { instanceById } from './instances-data.js';

const entrances = new Map([
  ['lower-blackrock-spire', [{
    id: 'shared-spire-entrance', name: 'Shared Spire entrance', floor: 4, pos: [.254422, .390527],
  }]],
  ['blackrock-depths', [{
    id: 'detention-block-entrance', name: 'Dungeon entrance', floor: 1, pos: [.336850, .777910], classicArt: true,
  }]],
  ['blackwing-lair', [{
    id: 'dragonmaw-garrison-entrance', name: 'Raid entrance', floor: 1, pos: [.530783, .846944],
  }]],
  ['gnomeregan', [{
    id: 'hall-of-gears-entrance', name: 'Main entrance', floor: 1, pos: [.645120, .255923],
  }, {
    id: 'workshop-entrance', name: 'Workshop entrance', floor: 3, pos: [.851502, .569723],
  }]],
  ['temple-of-ahnqiraj', [{
    id: 'temple-gates-entrance', name: 'Raid entrance', floor: 2, pos: [.523784, .275482],
  }]],
]);

export function instanceFloorEntrances(instanceId, floors = []) {
  const instance = instanceById.get(instanceId);
  if (!instance || !entrances.has(instanceId)) return [];

  return entrances.get(instanceId).filter(entrance => {
    const original = instance.floors.find(({ floor }) => floor === entrance.floor)?.image;
    return floors.some(({ floor, image }) => floor === entrance.floor && image && (
      image === original || (entrance.classicArt && image === instance.classicImage)
    ));
  }).map(({ classicArt, pos, ...entrance }) => ({ ...entrance, pos: [...pos] }));
}
